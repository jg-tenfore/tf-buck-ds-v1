/**
 * Concept C (Dec 16): the "New tee schedule" wizard.
 *
 * Everything here is plain data and rules: the steps, the one line of context for every field, which
 * part of the golfer preview each field lights up, and the checks the Review step shows. The wizard
 * edits the shared `TeeSchedule` model directly. A block's `stop` always holds the last tee time
 * itself (never an odd "10:41"), so `teeTimes()` from the shared model gives the same list.
 */
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { gapLabel, lastTeeTime, teeTimes } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";

/* ------------------------------------------------------------------ */
/*  Steps                                                              */
/* ------------------------------------------------------------------ */

export type StepId = "basics" | "tee-times" | "who-can-book" | "online" | "review";

export const STEPS: { id: StepId; title: string; description: string }[] = [
    { id: "basics", title: "Basics", description: "Name, courses and days" },
    { id: "tee-times", title: "Tee times", description: "First, gap and last" },
    { id: "who-can-book", title: "Who can book", description: "Holes, players, carts" },
    { id: "online", title: "Online booking", description: "What golfers can book" },
    { id: "review", title: "Review", description: "Check and create" },
];

/* ------------------------------------------------------------------ */
/*  Fields: one line of context each, and what they light up           */
/* ------------------------------------------------------------------ */

export type FieldName =
    | "name"
    | "courses"
    | "dates"
    | "weekdays"
    | "notes"
    | "blockName"
    | "firstTee"
    | "gap"
    | "lastTee"
    | "holes"
    | "backNine"
    | "minPlayers"
    | "memberships"
    | "customerTypes"
    | "transport"
    | "onlineMode"
    | "onlineFrom"
    | "onlineTo";

/** A focused field: its name, plus the block it belongs to (for block fields). */
export interface FocusKey {
    field: FieldName;
    block?: number;
}

export const FIELD_HELP: Record<FieldName, { line: string; staffOnly?: boolean }> = {
    name: { line: "Only staff see the name. Golfers never see it.", staffOnly: true },
    courses: { line: "Golfers pick the course at the top of the tee-time page." },
    dates: { line: "Golfers can only book days inside these dates." },
    weekdays: { line: "Days you leave off show no tee times to golfers." },
    notes: { line: "Notes for golfers show as a banner above the tee times." },
    blockName: { line: "Shows as the heading over this block's times. Blank uses Morning, Afternoon or Twilight." },
    firstTee: { line: "The first time golfers can pick in this block." },
    gap: { line: "Golfers see a new tee time this many minutes apart." },
    lastTee: { line: "The last time golfers can pick in this block. No more typing 10:41 to get 10:40." },
    holes: { line: "Golfers pick 9 or 18 holes from these choices." },
    backNine: { line: 'Times that start on hole 10 get a "Back 9" tag.' },
    minPlayers: { line: "Golfers must book at least this many players." },
    memberships: { line: 'Only golfers with these memberships can book. Others see a "Members only" tag.' },
    customerTypes: { line: "Only these kinds of golfers can book these times." },
    transport: { line: "Golfers choose from these at checkout. None picked means all of them." },
    onlineMode: { line: "Pick which of this block's times golfers can book online." },
    onlineFrom: { line: 'Until this time, golfers see "Opens online at …" and can\'t book these times online.' },
    onlineTo: { line: "After this time, golfers can't book these times online. They call the pro shop." },
};

/** The preview spots a field lights up (matched against `data-preview` in the golfer preview). */
export const previewTargets = (focus: FocusKey | null): string[] => {
    if (!focus) return [];
    const b = focus.block ?? 0;
    switch (focus.field) {
        case "name":
            return [];
        case "courses":
            return ["course"];
        case "dates":
        case "weekdays":
            return ["dates"];
        case "notes":
            return ["notes"];
        case "blockName":
            return [`block-${b}-head`];
        case "firstTee":
            return [`block-${b}-first`];
        case "gap":
            return [`block-${b}-rows`];
        case "lastTee":
            return [`block-${b}-last`];
        case "holes":
            return ["filter-holes", `block-${b}-holes`, "checkout-holes"];
        case "backNine":
            return [`block-${b}-back9`];
        case "minPlayers":
            return ["filter-players", `block-${b}-players`, "checkout-players"];
        case "memberships":
        case "customerTypes":
            return [`block-${b}-members`];
        case "transport":
            return ["checkout-transport"];
        case "onlineMode":
            return [`block-${b}`];
        case "onlineFrom":
            return [`block-${b}-opens`];
        case "onlineTo":
            return [`block-${b}-closes`];
    }
};

/* ------------------------------------------------------------------ */
/*  Block helpers                                                      */
/* ------------------------------------------------------------------ */

const END_OF_DAY = 23 * 60 + 59;

/** Every time a block's first tee time and gap can make, up to the end of the day. */
export const possibleTimes = (part: Pick<SchedulePart, "start" | "gap">) =>
    teeTimes({ start: part.start, gap: part.gap, stop: END_OF_DAY, atTeeTimeNumber: null });

/** The tee times a block makes. */
export const blockTimes = (part: SchedulePart) => teeTimes(part);

/** Golfer-facing heading: the block's name, else the time of day it starts. */
export const blockHeading = (part: SchedulePart) => {
    if (part.description.trim()) return part.description.trim();
    if (part.start < 12 * 60) return "Morning";
    if (part.start < 16 * 60) return "Afternoon";
    return "Twilight";
};

export const blockLabel = (part: SchedulePart, i: number) => (part.description.trim() ? `Block ${i + 1} · ${part.description.trim()}` : `Block ${i + 1}`);

/**
 * Keeps the last tee time on the new grid after the first time or gap changes. If the new first time
 * lands after the old last time, the block keeps its length instead (capped at the end of the day).
 */
export const withTimes = (part: SchedulePart, next: { start?: number; gap?: number }): SchedulePart => {
    const start = next.start ?? part.start;
    const gap = Math.max(1, next.gap ?? part.gap);
    const stop = part.stop >= start ? part.stop : Math.min(END_OF_DAY, start + Math.max(0, part.stop - part.start));
    const last = lastTeeTime({ start, gap, stop, atTeeTimeNumber: null });
    return { ...part, start, gap, stop: last, atTeeTimeNumber: null };
};

/** A new block that picks up where the last one ends. */
export const nextBlock = (schedule: TeeSchedule): SchedulePart => {
    const prev = schedule.parts[schedule.parts.length - 1];
    const start = prev ? Math.min(lastTeeTime(prev) + prev.gap, END_OF_DAY) : 7 * 60;
    const gap = prev?.gap ?? 10;
    const n = schedule.parts.length + 1;
    return {
        id: `part-${Date.now()}`,
        description: "",
        color: "",
        start,
        atSunrise: false,
        online: null,
        gap,
        stop: lastTeeTime({ start, gap, stop: Math.min(start + 180, END_OF_DAY), atTeeTimeNumber: null }),
        atSunset: false,
        atTeeTimeNumber: null,
        onlineStop: null,
        autoBlocks: n === 1 ? null : { minutesBeforeSunset: null, teeTimesBeforeSunset: null, disableReserve: false },
        holes: { frontMin: 9, frontMax: 18, backMin: null, backMax: null },
        restrictOnlineOnly: false,
        minPlayers: 1,
        shotgunGroups: null,
        filters: { memberships: [], customerTypes: [], transportTypes: [] },
        salesQuotas: [],
    };
};

/** The hole choices a block offers from one tee, as [9, 18], [18], [] … */
export const holeChoices = (min: number | null, max: number | null): number[] => {
    if (min === null && max === null) return [];
    const lo = min ?? max ?? 9;
    const hi = max ?? min ?? 18;
    return [9, 18].filter((h) => h >= lo && h <= hi);
};

/** Front tee: none picked means golfers can pick either. */
export const frontChoices = (part: SchedulePart) => {
    const c = holeChoices(part.holes.frontMin, part.holes.frontMax);
    return c.length ? c : [9, 18];
};

export const backChoices = (part: SchedulePart) => holeChoices(part.holes.backMin, part.holes.backMax);

export const choicesToRange = (choices: number[]): [9 | 18 | null, 9 | 18 | null] => {
    if (!choices.length) return [null, null];
    const sorted = [...choices].sort((a, b) => a - b) as (9 | 18)[];
    return [sorted[0], sorted[sorted.length - 1]];
};

/**
 * Online booking for a block. `online` is the clock time online booking for these times opens and
 * `onlineStop` the time it closes (11:59 PM = open until the end of the day). Staff only hides the
 * times from golfers completely (today's "Restrict Online Only").
 */
export type OnlineMode = "all" | "window" | "staff";

export const onlineMode = (part: SchedulePart): OnlineMode => {
    if (part.restrictOnlineOnly) return "staff";
    const opensLate = part.online !== null && part.online > 0;
    const closesEarly = part.onlineStop !== null && part.onlineStop < END_OF_DAY;
    return opensLate || closesEarly ? "window" : "all";
};

export const playersRange = (part: SchedulePart) => (part.minPlayers >= 4 ? "4" : `${Math.max(1, part.minPlayers)}–4`);

/* ------------------------------------------------------------------ */
/*  Checks for the Review step                                         */
/* ------------------------------------------------------------------ */

export interface Check {
    id: string;
    tone: "error" | "warning";
    title: string;
    detail: string;
    step: StepId;
}

export const checks = (s: TeeSchedule): Check[] => {
    const out: Check[] = [];
    if (!s.description.trim())
        out.push({ id: "name", tone: "error", title: "Add a name", detail: "Staff use it to find this schedule later.", step: "basics" });
    if (!s.subCourses.length && !s.forMainCourse)
        out.push({ id: "courses", tone: "error", title: "Pick at least one course", detail: "Golfers need a course to book.", step: "basics" });
    if (!s.startDate.trim() || !s.endDate.trim())
        out.push({ id: "dates", tone: "error", title: "Add start and end dates", detail: "The schedule needs days to run on.", step: "basics" });
    if (!s.weekdays.length)
        out.push({
            id: "weekdays",
            tone: "error",
            title: "Pick the days of the week",
            detail: "With no days picked, golfers see no tee times.",
            step: "basics",
        });

    s.parts.forEach((part, i) => {
        const prev = s.parts[i - 1];
        if (!prev) return;
        const prevLast = lastTeeTime(prev);
        if (part.start <= prevLast) {
            out.push({
                id: `overlap-${i}`,
                tone: "warning",
                title: `Block ${i} and Block ${i + 1} overlap`,
                detail:
                    part.start === prevLast
                        ? `Both have a ${formatTime(part.start)} tee time, so golfers would see it twice. Make Block ${i}'s last tee time earlier, or start Block ${i + 1} later.`
                        : `Block ${i + 1} starts at ${formatTime(part.start)}, before Block ${i} ends at ${formatTime(prevLast)}.`,
                step: "tee-times",
            });
        } else if (part.start - prevLast < Math.min(prev.gap, part.gap)) {
            out.push({
                id: `tight-${i}`,
                tone: "warning",
                title: `Only ${gapLabel(part.start - prevLast)} between Block ${i} and Block ${i + 1}`,
                detail: `${formatTime(prevLast)} and ${formatTime(part.start)} are closer than your gap. Groups may stack up on the first tee.`,
                step: "tee-times",
            });
        }
    });

    if (s.parts.length && s.parts.every((p) => p.restrictOnlineOnly))
        out.push({ id: "all-staff", tone: "warning", title: "Golfers can't book any time online", detail: "Every block is staff only.", step: "online" });

    return out;
};

/* ------------------------------------------------------------------ */
/*  Plain-language summary                                             */
/* ------------------------------------------------------------------ */

const WEEKDAY_ORDER = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const weekdaysLabel = (days: string[]) => {
    if (!days.length) return "no days";
    if (days.length === 7) return "every day";
    const sorted = WEEKDAY_ORDER.filter((d) => days.includes(d));
    const weekdays = WEEKDAY_ORDER.slice(1, 6);
    if (sorted.length === 5 && weekdays.every((d) => sorted.includes(d))) return "weekdays";
    if (sorted.length === 2 && sorted.includes("Saturday") && sorted.includes("Sunday")) return "weekends";
    const names = sorted.map((d) => `${d}s`);
    return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

export const listLabel = (items: string[]) => (items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

export const blockSentence = (part: SchedulePart) => {
    const times = blockTimes(part);
    return `${formatTime(times[0])} to ${formatTime(times[times.length - 1])}, every ${gapLabel(part.gap)} (${times.length} ${times.length === 1 ? "tee time" : "tee times"})`;
};
