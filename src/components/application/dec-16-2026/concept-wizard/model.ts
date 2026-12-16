/**
 * Concept C (Dec 16): the "New tee schedule" wizard.
 *
 * Everything here is plain data and rules: the steps, the one line of context for every field, which
 * part of the golfer preview each field lights up, and small helpers for blocks. The week of tee times
 * lives in `week.ts`, the wizard state and the preview selector in `state.ts`.
 */
import type { SchedulePart } from "@/components/application/tee-schedules/data";

/* ------------------------------------------------------------------ */
/*  Steps                                                              */
/* ------------------------------------------------------------------ */

export type StepId = "basics" | "tee-times" | "who-can-book" | "online" | "review";

export const STEPS: { id: StepId; title: string; description: string }[] = [
    { id: "basics", title: "Basics", description: "Name, courses and days" },
    { id: "tee-times", title: "Tee times", description: "Days, hours and gaps" },
    { id: "who-can-book", title: "Who can book", description: "Holes, players, carts" },
    { id: "online", title: "Online booking", description: "What golfers can book" },
    { id: "review", title: "Review", description: "Check and create" },
];

/* ------------------------------------------------------------------ */
/*  Fields: one line of context each, and what they light up           */
/* ------------------------------------------------------------------ */

export type FieldName =
    | "club"
    | "describe"
    | "status"
    | "reopen"
    | "closedReason"
    | "dayClosed"
    | "copyDays"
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

/** A focused field: its name, plus the block slot and the day (0 = Sunday) it belongs to. */
export interface FocusKey {
    field: FieldName;
    block?: number;
    day?: number;
}

export const FIELD_HELP: Record<FieldName, { line: string; staffOnly?: boolean }> = {
    club: { line: "Shows at the top of every Crane page. It comes from your club settings." },
    describe: { line: "Type your hours in plain words. It fills in the days below, and the phone updates." },
    status: { line: "Decides whether golfers see tee times, a walk-up note or a closed notice." },
    reopen: { line: 'Golfers see "Closed until" this date.' },
    closedReason: { line: 'Shows under the closed notice, like "Frost on the greens".' },
    dayClosed: { line: "Golfers see this day as Closed in the date strip." },
    copyDays: { line: "Copies one day's tee times to other days. Nothing changes for golfers until you copy." },
    name: { line: "Only staff see the name. Golfers never see it.", staffOnly: true },
    courses: { line: "Golfers pick the course at the top of the tee-time page." },
    dates: { line: "Golfers can only book days inside these dates." },
    weekdays: { line: "Days you leave off show as Closed to golfers." },
    notes: { line: "Notes for golfers show as a banner above the tee times." },
    blockName: { line: "Shows as the heading over this block's times. Blank uses Morning, Afternoon or Twilight." },
    firstTee: { line: "The first time golfers can pick. Type it, like 630a." },
    gap: { line: "Golfers see a new tee time this many minutes apart." },
    lastTee: { line: "The last time golfers can pick, from the times the gap makes. No more typing 10:41 to get 10:40." },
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
        case "club":
            return ["club"];
        case "describe":
        case "copyDays":
            return ["sections"];
        case "status":
        case "reopen":
            return ["status"];
        case "closedReason":
            return ["status-reason"];
        case "dayClosed":
            return ["dates", "sections"];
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

/** Golfer-facing heading: the block's name, else the time of day it starts. */
export const blockHeading = (part: SchedulePart) => {
    if (part.description.trim()) return part.description.trim();
    if (part.start < 12 * 60) return "Morning";
    if (part.start < 16 * 60) return "Afternoon";
    return "Twilight";
};

export const blockLabel = (part: SchedulePart, i: number) => (part.description.trim() ? `Block ${i + 1} · ${part.description.trim()}` : `Block ${i + 1}`);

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

export const listLabel = (items: string[]) => (items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
