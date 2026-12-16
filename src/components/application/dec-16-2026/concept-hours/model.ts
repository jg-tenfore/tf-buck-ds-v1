/**
 * Concept B · "Like setting business hours": the week editor's own shape, and how it maps back to
 * today's `TeeSchedule` model.
 *
 * The editor shows one row per weekday, and each row holds one or more blocks of hours. Under the
 * hood nothing new is needed:
 *
 * - **A block is a part.** Each block is a `SchedulePart` (start, gap, stop, rules), so the rules
 *   behind a block's "Rules" link are the part's holes, filters, min players and online times.
 * - **The days are the schedule's weekdays.** A schedule has one list of parts for all its days.
 *   So days with exactly the same blocks become one schedule, and a week with different hours on
 *   different days becomes several schedules (see `toSchedules`): Mon–Tue at 8 minutes and
 *   Wed–Sun at 10 minutes save as two schedules with the same name, dates and courses.
 * - **"Last tee time" is saved as `stop`.** Today's rule keeps every time at or before the stop,
 *   so saving the last tee time itself gives exactly that last tee time.
 * - **Special dates** map to today's Additional Dates and Override All: "Normal hours" adds the
 *   date to the matching weekly schedule's Additional Dates; "Special hours" and "Closed" save as
 *   their own one-day schedule with Override All on ("Closed" has no parts, so no tee times).
 */
import { SUB_COURSES, type SchedulePart, type TeeSchedule, lastTeeTime, teeTimes } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";
import { listWords, plural, shortTime } from "../concept-form/shared";

/** Monday first, like most business-hours editors. */
export const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const WEEKDAY_NAMES = DAY_ORDER.slice(0, 5);
export const WEEKEND_NAMES = DAY_ORDER.slice(5);

export interface DayHours {
    day: string;
    open: boolean;
    /** Each block is a part. */
    blocks: SchedulePart[];
}

export type SpecialMode = "closed" | "special" | "normal";

export interface SpecialDate {
    id: string;
    label: string;
    /** "Dec 24, 2026". */
    start: string;
    /** Blank for a single day. */
    end: string;
    mode: SpecialMode;
    blocks: SchedulePart[];
}

export interface HoursDraft {
    name: string;
    forMainCourse: boolean;
    subCourses: string[];
    startDate: string;
    endDate: string;
    publicNotes: string;
    isDefault: boolean;
    days: DayHours[];
    special: SpecialDate[];
}

let uid = 0;
export const newId = (prefix = "block") => `${prefix}-${Date.now().toString(36)}-${(uid++).toString(36)}`;

/** A copy of a block with a fresh id (for "Copy to all days"). */
export const cloneBlock = (b: SchedulePart): SchedulePart => ({
    ...b,
    id: newId(),
    filters: { ...b.filters },
    holes: { ...b.holes },
    salesQuotas: [...b.salesQuotas],
});

/** Stop → the last tee time it really makes, so the field shows 3:20 PM rather than 3:21 PM. */
const tidy = (p: SchedulePart): SchedulePart => {
    const last = p.atTeeTimeNumber || p.atSunset ? undefined : lastTeeTime(p);
    return last === undefined ? p : { ...p, stop: last };
};

/**
 * Builds the week from one schedule. By default only the schedule's own weekdays are open;
 * `allDays` opens every day with the same blocks, and `gapByDay` changes the gap on some days
 * (e.g. 8 minutes on Monday and Tuesday).
 */
export const fromSchedule = (schedule: TeeSchedule, opts: { allDays?: boolean; gapByDay?: Record<string, number> } = {}): HoursDraft => ({
    name: schedule.description,
    forMainCourse: schedule.forMainCourse,
    subCourses: schedule.subCourses,
    startDate: schedule.startDate,
    endDate: schedule.endDate,
    publicNotes: schedule.publicNotes,
    isDefault: schedule.isDefault,
    days: DAY_ORDER.map((day) => {
        const open = opts.allDays || schedule.weekdays.includes(day);
        const gap = opts.gapByDay?.[day];
        return {
            day,
            open,
            blocks: schedule.parts.map((p, i) => {
                const withGap = gap ? { ...p, gap } : p;
                return { ...tidy(withGap), id: `${day.slice(0, 3).toLowerCase()}-${i}` };
            }),
        };
    }),
    special: [],
});

/* ------------------------------------------------------------------ */
/*  Reading a block                                                     */
/* ------------------------------------------------------------------ */

/** Today's rule (`teeTimes` in data.ts): first tee time, then every gap, up to the stop. */
export const blockTimes = (b: SchedulePart): number[] => teeTimes(b);

/** A new block after the last one: starts one gap after it ends, runs two hours, same rules. */
export const nextBlock = (blocks: SchedulePart[], template: SchedulePart): SchedulePart => {
    const prev = blocks[blocks.length - 1];
    if (!prev) return { ...cloneBlock(template), start: 7 * 60, stop: 18 * 60, gap: 10 };
    const pt = blockTimes(prev);
    const start = (pt[pt.length - 1] ?? prev.start) + prev.gap;
    return { ...cloneBlock(prev), description: "", color: "", start, stop: Math.min(start + 120, 23 * 60 + 50), autoBlocks: null };
};

export const dayTimes = (blocks: SchedulePart[]) => blocks.flatMap(blockTimes);

/** "Anyone · 9 or 18 holes · 1+ players · books online". */
export const rulesSentence = (b: SchedulePart) => {
    const who = [...b.filters.memberships, ...b.filters.customerTypes];
    const whoText = who.length === 0 ? "Anyone" : who.length <= 2 ? who.join(", ") : `${who.slice(0, 2).join(", ")} +${who.length - 2}`;
    const { frontMin, frontMax, backMin, backMax } = b.holes;
    const holes = frontMin === 9 && frontMax === 9 ? "9 holes" : frontMin === 18 && frontMax === 18 ? "18 holes" : "9 or 18 holes";
    const tees = backMin !== null || backMax !== null ? " · 1st or 10th tee" : "";
    const t = b.filters.transportTypes;
    const ride = t.length === 0 ? "" : t.length === 1 && t[0] === "Cart" ? " · cart only" : ` · ${t.join(", ").toLowerCase()}`;
    const online =
        b.online === null && b.onlineStop === null
            ? "books online"
            : b.online === null
              ? `online until ${formatTime(b.onlineStop!)}`
              : `online from ${formatTime(b.online)}${b.onlineStop === null ? "" : ` to ${formatTime(b.onlineStop)}`}`;
    return `${whoText} · ${holes}${tees} · ${b.minPlayers}+ ${b.minPlayers === 1 ? "player" : "players"}${ride} · ${online}`;
};

/** Same hours and rules (ignores ids), so days can share one schedule. */
const signature = (blocks: SchedulePart[]) => JSON.stringify(blocks.map(({ id: _id, ...rest }) => rest));

/** ["Monday", "Tuesday", "Wednesday"] → "Mon–Wed"; non-runs → "Mon, Wed". */
export const dayRangeLabel = (days: string[]) => {
    if (days.length === 7) return "Every day";
    const idx = days.map((d) => DAY_ORDER.indexOf(d)).sort((a, b) => a - b);
    const runs: number[][] = [];
    for (const i of idx) {
        const run = runs[runs.length - 1];
        if (run && run[run.length - 1] === i - 1) run.push(i);
        else runs.push([i]);
    }
    const short = (i: number) => DAY_ORDER[i].slice(0, 3);
    return runs
        .map((r) => (r.length === 1 ? short(r[0]) : r.length === 2 ? `${short(r[0])}, ${short(r[1])}` : `${short(r[0])}–${short(r[r.length - 1])}`))
        .join(", ");
};

/** Open days grouped by identical hours, in week order. */
export const groupDays = (days: DayHours[]) => {
    const groups: { days: string[]; blocks: SchedulePart[] }[] = [];
    for (const d of days) {
        if (!d.open || d.blocks.length === 0) continue;
        const sig = signature(d.blocks);
        const g = groups.find((x) => signature(x.blocks) === sig);
        if (g) g.days.push(d.day);
        else groups.push({ days: [d.day], blocks: d.blocks });
    }
    return groups;
};

/** "6:00 AM – 6:21 PM · 77 tee times". */
export const hoursLine = (blocks: SchedulePart[]) => {
    const times = dayTimes(blocks);
    if (!times.length) return "No tee times";
    return `${formatTime(Math.min(...times))} – ${formatTime(Math.max(...times))} · ${plural(times.length, "tee time")}`;
};

/** Problems between blocks on one day: the same time twice, or less than a gap apart. */
export const blockIssue = (prev: SchedulePart | undefined, b: SchedulePart) => {
    if (!prev) return null;
    const pt = blockTimes(prev);
    const last = pt[pt.length - 1];
    if (last === undefined) return null;
    const diff = b.start - last;
    if (diff >= Math.min(prev.gap, b.gap)) return null;
    return {
        last,
        fixStart: last + prev.gap,
        text:
            diff < 0
                ? `Starts before the hours above end (${shortTime(last)})`
                : diff === 0
                  ? `${formatTime(last)} is also in the hours above`
                  : `Only ${plural(diff, "min")} after the hours above`,
    };
};

/** Tidies a day: last tee times onto the gap, then each block starts a gap after the one above. */
export const fixBlocks = (blocks: SchedulePart[]) => {
    const out: SchedulePart[] = [];
    for (const b of blocks) {
        let next = tidy(b);
        const issue = blockIssue(out[out.length - 1], next);
        if (issue) next = tidy({ ...next, start: issue.fixStart });
        out.push(next);
    }
    return out;
};

/** How many blocks have something to check (a last tee time off the gap, or a clash with the block above). */
export const countIssues = (blocks: SchedulePart[]) =>
    blocks.filter((b, i) => blockIssue(blocks[i - 1], b) || (!b.atTeeTimeNumber && !b.atSunset && lastTeeTime(b) !== b.stop)).length;

/* ------------------------------------------------------------------ */
/*  Saving: the week → today's schedules                                */
/* ------------------------------------------------------------------ */

const WEEKDAY_OF = (date: string) => {
    const d = new Date(date);
    return Number.isNaN(d.getTime()) ? null : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()];
};

/**
 * What Save would write, in today's model: one schedule per group of days with the same hours,
 * plus one Override All schedule per special date with special hours or closed.
 */
export const toSchedules = (draft: HoursDraft, base: TeeSchedule): TeeSchedule[] => {
    const common = {
        ...base,
        description: draft.name,
        forMainCourse: draft.forMainCourse,
        subCourses: draft.subCourses.filter((c) => SUB_COURSES.includes(c)),
        startDate: draft.startDate,
        endDate: draft.endDate,
        publicNotes: draft.publicNotes,
        isDefault: draft.isDefault,
        overrideAll: false,
        additionalDates: [] as TeeSchedule["additionalDates"],
    };

    const weekly: TeeSchedule[] = groupDays(draft.days).map((g, i) => ({
        ...common,
        id: `${base.id}-${i + 1}`,
        weekdays: DAY_ORDER.filter((d) => g.days.includes(d)),
        parts: g.blocks,
    }));

    // "Normal hours" on a date: add it to the weekly schedule that runs on that weekday.
    for (const s of draft.special.filter((x) => x.mode === "normal")) {
        const day = WEEKDAY_OF(s.start);
        const target = weekly.find((w) => day && w.weekdays.includes(day)) ?? weekly[0];
        target?.additionalDates.push({ start: s.start, end: s.end || s.start });
    }

    // "Special hours" and "Closed": their own schedule that wins over the others on that date.
    const overrides: TeeSchedule[] = draft.special
        .filter((x) => x.mode !== "normal")
        .map((s) => ({
            ...common,
            id: `${base.id}-${s.id}`,
            description: `${draft.name || "Schedule"} · ${s.label || s.start}`,
            startDate: s.start,
            endDate: s.end || s.start,
            weekdays: [...DAY_ORDER],
            isDefault: false,
            overrideAll: true,
            parts: s.mode === "closed" ? [] : s.blocks,
        }));

    return [...weekly, ...overrides];
};

/** "Saves as 2 schedules: Mon, Tue (3 parts) and Wed–Sun (3 parts)." */
export const savesAsSentence = (schedules: TeeSchedule[]) => {
    const weekly = schedules.filter((s) => !s.overrideAll);
    const extra = schedules.length - weekly.length;
    const parts = weekly.map((s) => `${dayRangeLabel(s.weekdays)} (${plural(s.parts.length, "part")})`);
    return `Saves as ${plural(schedules.length, "schedule")}: ${listWords(parts)}${extra ? `, plus ${plural(extra, "special-date schedule")}` : ""}.`;
};
