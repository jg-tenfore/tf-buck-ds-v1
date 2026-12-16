/**
 * "Describe your tee times": turns a plain sentence into the week's rows. Local and deterministic:
 * no network, no AI. It reads, clause by clause (split on commas, semicolons and new lines):
 *
 * - days: "Mon–Fri", "monday through friday", "Sat & Sun", "Sat/Sun", "weekdays", "weekends",
 *   "daily", "every day", "all week", single days ("Tuesday", "Tues", "Thurs");
 * - closed days: "closed Sundays", "Sun closed";
 * - time ranges: "6:30am–6pm", "630a-6p", "7 to 11am", "noon-5pm", "18:00-20:00";
 * - gaps: "every 10 min", "10 minutes apart", "10-minute gaps";
 * - extra blocks: "twilight from 3pm" (splits every open day's block at 3:00 PM and names the new
 *   block Twilight), "and 3–6pm" (adds a block to the days of the clause before it).
 *
 * A clause with times but no days uses the previous clause's days (or every day if it's first).
 * Days never mentioned are set to Closed, and anything it can't read is handed back to show.
 */
import { WEEKDAYS } from "@/components/application/tee-schedules/data";
import { formatTime, parseTime } from "@/components/application/time-picker/time-picker";
import type { DayBlock, Week } from "./week";
import { blockTimesOf, daysLabel, fitBlock } from "./week";

export interface ParseResult {
    week: Week;
    /** Names for block slots it learned ("Twilight" for slot 1). */
    names: string[];
    /** Plain lines of what it understood. */
    understood: string[];
    /** Bits of the text it couldn't read. */
    unread: string[];
    /** True when it found nothing usable. */
    empty: boolean;
}

export const EXAMPLE = "Mon–Fri 6:30am–6pm every 10 min, weekends 6am–7pm every 8 min, twilight from 3pm";

const DAY_WORDS: [string, number][] = [
    ["sundays", 0],
    ["sunday", 0],
    ["sun", 0],
    ["mondays", 1],
    ["monday", 1],
    ["mon", 1],
    ["tuesdays", 2],
    ["tuesday", 2],
    ["tues", 2],
    ["tue", 2],
    ["wednesdays", 3],
    ["wednesday", 3],
    ["weds", 3],
    ["wed", 3],
    ["thursdays", 4],
    ["thursday", 4],
    ["thurs", 4],
    ["thur", 4],
    ["thu", 4],
    ["fridays", 5],
    ["friday", 5],
    ["fri", 5],
    ["saturdays", 6],
    ["saturday", 6],
    ["sat", 6],
];
const DAY_RE = DAY_WORDS.map(([w]) => w).join("|");
const dayIndex = (w: string) => DAY_WORDS.find(([x]) => x === w)?.[1] ?? -1;

const TIME = "(?:noon|midnight|\\d{1,2}:\\d{2}\\s*(?:am|pm|a|p)?|\\d{3,4}\\s*(?:am|pm|a|p)?|\\d{1,2}\\s*(?:am|pm|a|p)?)";

const STOPWORDS = new Set(
    "open opens opening from and at tee times time the on with golf start starts starting first last until we are is our hours course a an of then tees between also plus".split(
        " ",
    ),
);

const ALL = [0, 1, 2, 3, 4, 5, 6];

/**
 * Reads a start and end time. A start with no am/pm follows the end when that keeps it earlier,
 * except a day's first block starting 5–9 with a short same-period range ("6-7pm" means 6:00 AM).
 */
const readRange = (a: string, b: string, firstBlock: boolean): [number, number] | null => {
    const hasSuffix = (t: string) => /(a|p|am|pm|noon|midnight)$/.test(t.replace(/\s/g, ""));
    const end = parseTime(b, "PM");
    if (end === null) return null;
    let start: number | null;
    if (hasSuffix(a)) start = parseTime(a);
    else {
        const same = parseTime(a, end >= 12 * 60 ? "PM" : "AM");
        const morning = parseTime(a, "AM");
        const early = morning !== null && morning >= 5 * 60 && morning <= 9 * 60 + 59;
        start = same !== null && same < end && !(firstBlock && early && end - same < 4 * 60) ? same : morning;
    }
    if (start === null || start >= end) return null;
    return [start, end];
};

interface Clause {
    text: string;
    days: number[] | null;
    closed: boolean;
    ranges: [number, number][];
    from: number | null;
    name: string | null;
    gap: number | null;
    leftover: string[];
}

const readClause = (raw: string): Clause => {
    let s = ` ${raw} `;
    // Only a clause that names its days starts a day ("and 6-8pm" adds an evening block).
    const namesDays = new RegExp(`\\b(?:${DAY_RE}|weekdays?|weekends?|daily|every\\s*day|everyday|all\\s+week)\\b`).test(raw);
    const take = (re: RegExp, fn: (m: RegExpExecArray) => void) => {
        let m: RegExpExecArray | null;
        const g = new RegExp(re.source, "g");
        while ((m = g.exec(s))) {
            fn(m);
            s = s.slice(0, m.index) + " ".repeat(m[0].length) + s.slice(m.index + m[0].length);
            g.lastIndex = m.index + m[0].length;
        }
    };

    let gap: number | null = null;
    take(/\bevery\s+(\d{1,2})\s*(?:min(?:ute)?s?|m)\b|\b(\d{1,2})\s*-?\s*min(?:ute)?s?\s*(?:apart|gaps?|intervals?)?/, (m) => {
        gap = Number(m[1] ?? m[2]);
    });

    const ranges: [number, number][] = [];
    take(new RegExp(`(${TIME})\\s*-\\s*(${TIME})`), (m) => {
        const r = readRange(m[1], m[2], ranges.length === 0 && namesDays);
        if (r) ranges.push(r);
    });

    let name: string | null = null;
    let from: number | null = null;
    take(new RegExp(`\\b(twilight|evening|afternoon|late)?\\s*(?:from|after|starting(?:\\s+at)?|starts\\s+at)\\s+(${TIME})(?![a-z0-9:]|\\s*-)`), (m) => {
        const t = parseTime(m[2], "PM");
        if (t !== null) {
            from = t;
            if (m[1]) name = m[1][0].toUpperCase() + m[1].slice(1);
        }
    });
    take(/\btwilight\b/, () => {
        name = name ?? "Twilight";
    });

    let days: number[] | null = null;
    const addDays = (list: number[]) => {
        days = Array.from(new Set([...(days ?? []), ...list])).sort((a, b) => a - b);
    };
    take(new RegExp(`\\b(${DAY_RE})\\s*-\\s*(${DAY_RE})\\b`), (m) => {
        const a = dayIndex(m[1]);
        const b = dayIndex(m[2]);
        const list: number[] = [];
        for (let d = a; ; d = (d + 1) % 7) {
            list.push(d);
            if (d === b || list.length > 7) break;
        }
        addDays(list);
    });
    take(/\b(?:weekdays?|mon\s*-\s*fri)\b/, () => addDays([1, 2, 3, 4, 5]));
    take(/\bweekends?\b/, () => addDays([0, 6]));
    take(/\b(?:daily|every\s*day|everyday|all\s+week|7\s+days(?:\s+a\s+week)?)\b/, () => addDays(ALL));
    take(new RegExp(`\\b(${DAY_RE})\\b`), (m) => addDays([dayIndex(m[1])]));

    let closed = false;
    take(/\b(?:closed|no\s+tee\s+times|shut)\b/, () => {
        closed = true;
    });

    const leftover = s
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z0-9:]/g, ""))
        .filter((w) => w.length > 1 && !STOPWORDS.has(w));

    return { text: raw.trim(), days, closed, ranges, from, name, gap, leftover };
};

export const parseHours = (input: string): ParseResult => {
    const text = input
        .toLowerCase()
        .replace(/[–—]/g, "-")
        .replace(/\b(?:to|through|thru|till|until)\b/g, "-")
        .replace(/[&+/]/g, " and ")
        .replace(/\ba\.m\.?/g, "am")
        .replace(/\bp\.m\.?/g, "pm");
    const clauses = text
        .split(/[,;\n]+|\.\s+|\.$/)
        .map((c) => c.trim())
        .filter(Boolean)
        .map(readClause);

    const week: Week = WEEKDAYS.map(() => ({ closed: true, blocks: [] }));
    const mentioned = new Set<number>();
    const names: string[] = [];
    const understood: string[] = [];
    const unread: string[] = [];
    let current: number[] | null = null;

    for (const c of clauses) {
        const useful = c.closed || c.ranges.length > 0 || c.from !== null || c.days !== null;

        if (c.closed && c.days) {
            for (const d of c.days) {
                week[d] = { closed: true, blocks: [] };
                mentioned.add(d);
            }
            understood.push(`${daysLabel(c.days)}: closed`);
        }

        if (c.ranges.length) {
            const days: number[] = c.days ?? current ?? ALL;
            const gap = c.gap ?? 10;
            const blocks: DayBlock[] = c.ranges.map(([a, b]) => fitBlock({ start: a, gap, stop: b }));
            for (const d of days) {
                // A clause that names its days sets them; "and 3–6pm" adds to the days before it.
                week[d] = { closed: false, blocks: c.days ? blocks : [...week[d].blocks, ...blocks] };
                mentioned.add(d);
            }
            const line = blocks.map((b) => `${formatTime(b.start)} to ${formatTime(b.stop)}`).join(" and ");
            understood.push(
                `${daysLabel(days)}: ${line}, every ${gap} min${c.gap === null ? " (no gap given, so 10)" : ""}${c.days ? "" : " (added to the days before it)"}`,
            );
            if (c.name) names[week[days[0]].blocks.length - 1] = c.name;
            current = days;
        } else if (c.from !== null) {
            // "Twilight from 3pm": split the block that holds 3:00 PM on every open day (or the named days).
            const days: number[] = c.days ?? ALL;
            const hit: number[] = [];
            for (const d of days) {
                const day = week[d];
                if (day.closed) continue;
                const k = day.blocks.findIndex((b) => b.start < c.from! && b.stop >= c.from!);
                if (k === -1) continue;
                const b = day.blocks[k];
                const before = fitBlock({ start: b.start, gap: b.gap, stop: c.from! - 1 });
                const after = fitBlock({ start: c.from!, gap: c.gap ?? b.gap, stop: b.stop });
                day.blocks = [...day.blocks.slice(0, k), before, after, ...day.blocks.slice(k + 1)];
                hit.push(d);
                if (c.name) names[k + 1] = c.name;
            }
            const on = daysLabel(hit);
            if (hit.length) understood.push(`${c.name ?? "New block"} from ${formatTime(c.from)} on ${on === "Every day" ? "every day" : on}`);
            else unread.push(`"${c.text}" (no open day has tee times at ${formatTime(c.from)})`);
        } else if (c.days && !c.closed) {
            unread.push(`"${c.text}" (days but no times)`);
        }

        if (!useful) unread.push(`"${c.text}"`);
        else if (c.leftover.length) unread.push(`"${c.leftover.join(" ")}" in "${c.text}"`);
    }

    const any = mentioned.size > 0;
    const notMentioned = ALL.filter((d) => !mentioned.has(d));
    if (any && notMentioned.length) understood.push(`Not mentioned, so set to closed: ${daysLabel(notMentioned)}`);
    for (const d of ALL) if (!week[d].closed && week[d].blocks.every((b) => blockTimesOf(b).length === 0)) week[d].closed = true;

    return { week, names, understood, unread, empty: !any };
};
