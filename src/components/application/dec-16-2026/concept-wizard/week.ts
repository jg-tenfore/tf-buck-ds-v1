/**
 * The week of tee times behind the Tee times step: one row per day (Sunday first), each closed or
 * holding one or more blocks. A block is a first tee time, a gap and a last tee time; the last tee
 * time is always one of the times the gap makes.
 *
 * How it saves: days with exactly the same blocks share one tee schedule (its weekdays), and each
 * block becomes a part of that schedule. The k-th block of every day shares the k-th part's
 * settings (holes, players, filters, online booking), which the wizard keeps in `schedule.parts`.
 */
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { WEEKDAYS, gapLabel, lastTeeTime, teeTimes } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";

export interface DayBlock {
    start: number;
    gap: number;
    /** The last tee time itself. */
    stop: number;
}

export interface DayHours {
    closed: boolean;
    blocks: DayBlock[];
}

/** Index 0 is Sunday, like `WEEKDAYS`. */
export type Week = DayHours[];

export type ScheduleStatus = "open" | "no-times" | "temp-closed" | "season-closed";

export interface Closure {
    reopen: string;
    reason: string;
}

export const END_OF_DAY = 23 * 60 + 59;
export const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Snaps a block so its last tee time is on the grid its first time and gap make. */
export const fitBlock = (b: DayBlock): DayBlock => {
    const gap = Math.max(1, Math.round(b.gap));
    const stop = lastTeeTime({ start: b.start, gap, stop: Math.max(b.start, Math.min(b.stop, END_OF_DAY)), atTeeTimeNumber: null });
    return { start: b.start, gap, stop };
};

/** Keeps the last tee time after the first time or gap changes (or keeps the length if it would flip). */
export const changeBlock = (b: DayBlock, next: Partial<DayBlock>): DayBlock => {
    const start = next.start ?? b.start;
    const gap = next.gap ?? b.gap;
    const stop = next.stop ?? (b.stop >= start ? b.stop : Math.min(END_OF_DAY, start + Math.max(0, b.stop - b.start)));
    return fitBlock({ start, gap, stop });
};

export const blockTimesOf = (b: DayBlock) => teeTimes({ start: b.start, gap: b.gap, stop: b.stop, atTeeTimeNumber: null });

/** Every time a block's first tee time and gap can make, to the end of the day. */
export const possibleTimesOf = (b: Pick<DayBlock, "start" | "gap">) => teeTimes({ start: b.start, gap: b.gap, stop: END_OF_DAY, atTeeTimeNumber: null });

/** A new block for a day: after its last block (twilight), or 7:00 AM to 6:00 PM. */
export const newBlockFor = (day: DayHours): DayBlock => {
    const last = day.blocks[day.blocks.length - 1];
    if (!last) return fitBlock({ start: 7 * 60, gap: 10, stop: 18 * 60 });
    const start = Math.min(last.stop + last.gap, END_OF_DAY);
    return fitBlock({ start, gap: last.gap, stop: Math.min(start + 120, END_OF_DAY) });
};

export const dayCount = (day: DayHours) => (day.closed ? 0 : day.blocks.reduce((n, b) => n + blockTimesOf(b).length, 0));

export const weekFromSchedule = (s: TeeSchedule): Week =>
    WEEKDAYS.map((name) => ({
        closed: !s.weekdays.includes(name),
        blocks: s.parts.map((p) => fitBlock({ start: p.start, gap: p.gap, stop: lastTeeTime(p) })),
    }));

export const openDays = (week: Week) => WEEKDAYS.filter((_, i) => !week[i].closed);

/** How many blocks the busiest open day has (so how many parts' settings are in use). */
export const slotCount = (week: Week) => Math.max(1, ...week.filter((d) => !d.closed).map((d) => d.blocks.length));

/** A part's settings (holes, filters, online…) for the k-th block of a day. */
export const defaultSlot = (k: number): SchedulePart => ({
    id: `part-${k + 1}`,
    description: "",
    color: "",
    start: 7 * 60,
    atSunrise: false,
    online: null,
    gap: 10,
    stop: 18 * 60,
    atSunset: false,
    atTeeTimeNumber: null,
    onlineStop: null,
    autoBlocks: k === 0 ? null : { minutesBeforeSunset: null, teeTimesBeforeSunset: null, disableReserve: false },
    holes: { frontMin: null, frontMax: null, backMin: null, backMax: null },
    restrictOnlineOnly: false,
    minPlayers: 1,
    shotgunGroups: null,
    filters: { memberships: [], customerTypes: [], transportTypes: [] },
    salesQuotas: [],
});

/** Makes sure there's a settings part for every block slot. Never drops settings. */
export const withSlots = (schedule: TeeSchedule, week: Week): TeeSchedule => {
    const n = slotCount(week);
    if (schedule.parts.length >= n) return schedule;
    const parts = [...schedule.parts];
    for (let k = parts.length; k < n; k++) parts.push(defaultSlot(k));
    return { ...schedule, parts };
};

/** The day's blocks as full parts: the slot's settings with the day's times. */
export const dayParts = (schedule: TeeSchedule, day: DayHours): SchedulePart[] =>
    day.closed ? [] : day.blocks.map((b, k) => ({ ...(schedule.parts[k] ?? defaultSlot(k)), start: b.start, gap: b.gap, stop: b.stop, atTeeTimeNumber: null }));

const hoursKey = (day: DayHours) => day.blocks.map((b) => `${b.start}/${b.gap}/${b.stop}`).join("|");

/** Open days grouped by identical hours, in week order. */
export const groupByHours = (week: Week) => {
    const groups: { days: number[]; blocks: DayBlock[] }[] = [];
    week.forEach((day, i) => {
        if (day.closed) return;
        const key = hoursKey(day);
        const g = groups.find((x) => hoursKey({ closed: false, blocks: x.blocks }) === key);
        if (g) g.days.push(i);
        else groups.push({ days: [i], blocks: day.blocks });
    });
    return groups;
};

/** "Mon–Fri", "Sat & Sun", "Mon, Wed & Fri", "Every day". */
export const daysLabel = (days: number[]) => {
    if (days.length === 7) return "Every day";
    if (!days.length) return "No days";
    const sorted = [...days].sort((a, b) => a - b);
    if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) return "Sat & Sun";
    const runs: number[][] = [];
    sorted.forEach((d) => {
        const run = runs[runs.length - 1];
        if (run && d === run[run.length - 1] + 1) run.push(d);
        else runs.push([d]);
    });
    const parts = runs.flatMap((r) => (r.length >= 3 ? [`${SHORT_DAYS[r[0]]}–${SHORT_DAYS[r[r.length - 1]]}`] : r.map((d) => SHORT_DAYS[d])));
    return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} & ${parts[parts.length - 1]}`;
};

export const blockLine = (b: DayBlock) => {
    const times = blockTimesOf(b);
    return `${formatTime(b.start)} to ${formatTime(b.stop)}, every ${gapLabel(b.gap)} (${times.length} ${times.length === 1 ? "tee time" : "tee times"})`;
};

/** What gets saved: one tee schedule per set of hours. */
export const toSchedules = (schedule: TeeSchedule, week: Week): TeeSchedule[] =>
    groupByHours(week).map((g, n) => ({
        ...schedule,
        id: `${schedule.id}-${n + 1}`,
        weekdays: g.days.map((d) => WEEKDAYS[d]),
        parts: g.blocks.map((b, k) => ({ ...(schedule.parts[k] ?? defaultSlot(k)), start: b.start, gap: b.gap, stop: b.stop, atTeeTimeNumber: null })),
    }));
