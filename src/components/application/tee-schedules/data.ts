/**
 * Tee Schedules: the templates the daily tee sheet is generated from.
 *
 * One model shared by the legacy editor port (Golf › Create New Schedule) and the Dec 16 review
 * concepts. Times are whole minutes after midnight (570 = 9:30 AM); gaps are whole minutes.
 *
 * How the tee sheet is built today (Weston, Dec 15): start at the part's start time, add the gap
 * again and again, and keep every time that is at or before the stop time. So a 7:30 start, a
 * 10-minute gap and a 10:41 stop ends on 10:40; a 10:50 stop would add 10:50 too. Staff type an
 * odd stop time (10:41) to land the last tee time they want. The concepts replace "stop" with
 * "last tee time", picked from the times the gap actually makes.
 */
import { formatTime } from "@/components/application/time-picker/time-picker";

export type HoleOption = 9 | 18 | null;

export interface ScheduleFilters {
    memberships: string[];
    customerTypes: string[];
    transportTypes: string[];
}

export interface SchedulePart {
    id: string;
    /** "Part 1", or what the course called it ("Morning", "Twilight"). */
    description: string;
    /** Optional colour shown on the tee sheet for this part's times. */
    color: string;
    start: number;
    /** Only the first part can start at sunrise (it's locked on the others). */
    atSunrise: boolean;
    /** When this part's times open to golfers online; null = same as start. Part 1 only today. */
    online: number | null;
    /** Minutes between tee times. Shown today as "00:10:00". */
    gap: number;
    stop: number;
    atSunset: boolean;
    /** Stop after this many tee times instead of at a time. */
    atTeeTimeNumber: number | null;
    /** Online stop: the last time golfers can book online. Part 1 only today. */
    onlineStop: number | null;
    /** Parts 2+: block the last tee times before sunset. */
    autoBlocks: { minutesBeforeSunset: number | null; teeTimesBeforeSunset: number | null; disableReserve: boolean } | null;
    holes: { frontMin: HoleOption; frontMax: HoleOption; backMin: HoleOption; backMax: HoleOption };
    restrictOnlineOnly: boolean;
    minPlayers: number;
    shotgunGroups: number | null;
    filters: ScheduleFilters;
    salesQuotas: { label: string; amount: number }[];
}

export interface TeeSchedule {
    id: string;
    description: string;
    startDate: string;
    endDate: string;
    weekdays: string[];
    forMainCourse: boolean;
    subCourses: string[];
    nineHoleBlockCount: number;
    isDefault: boolean;
    overrideAll: boolean;
    additionalDates: { start: string; end: string }[];
    publicNotes: string;
    sunrise: { timeAfterSunrise: string; isBeforeSunrise: boolean; timeBeforeSunset: string; isAfterSunset: boolean };
    legacy: {
        splitTee: boolean;
        splitCount: number;
        splitTee2: boolean;
        splitCount2: number | null;
        hardStart2: number | null;
        hardStop2: number | null;
        gap2: string;
        shotgunGroups2: number | null;
    };
    parts: SchedulePart[];
}

/** Options the pickers offer (invented sample data; the repo is public). */
export const SUB_COURSES = ["East Course", "West Course", "Championship"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MEMBERSHIPS = ["Single Standard", "Single Premium", "Couple Premium", "Junior", "3-Month Simulator"];
export const CUSTOMER_TYPES = ["Public", "Member", "Junior", "Senior", "League"];
export const TRANSPORT_TYPES = ["Cart", "Single Rider Cart", "Push Cart", "Walking"];
export const HOLE_OPTIONS: HoleOption[] = [null, 9, 18];

const t = (h: number, m = 0) => h * 60 + m;

const blankPart = (n: number, start: number, stop: number, extra: Partial<SchedulePart> = {}): SchedulePart => ({
    id: `part-${n}`,
    description: "",
    color: "",
    start,
    atSunrise: false,
    online: null,
    gap: 10,
    stop,
    atSunset: false,
    atTeeTimeNumber: null,
    onlineStop: null,
    autoBlocks: n === 1 ? null : { minutesBeforeSunset: null, teeTimesBeforeSunset: null, disableReserve: false },
    holes: { frontMin: null, frontMax: null, backMin: null, backMax: null },
    restrictOnlineOnly: false,
    minPlayers: 1,
    shotgunGroups: null,
    filters: { memberships: [], customerTypes: [], transportTypes: [] },
    salesQuotas: [],
    ...extra,
});

/** "Main Tee Time Schedule (copy)", as it appears in today's Buck editor (the Dec 16 screenshots). */
export const MAIN_SCHEDULE_COPY: TeeSchedule = {
    id: "1134-copy",
    description: "Main Tee Time Schedule (copy)",
    startDate: "Dec 10, 2026",
    endDate: "Dec 10, 2026",
    weekdays: ["Thursday"],
    forMainCourse: false,
    subCourses: ["East Course", "West Course"],
    nineHoleBlockCount: 10,
    isDefault: false,
    overrideAll: true,
    additionalDates: [],
    publicNotes: "Please note: Due to inclement weather, we will be cart path only until further notice.",
    sunrise: { timeAfterSunrise: "00:00:00", isBeforeSunrise: false, timeBeforeSunset: "00:00:00", isAfterSunset: false },
    legacy: { splitTee: false, splitCount: 0, splitTee2: false, splitCount2: null, hardStart2: null, hardStop2: null, gap2: "00:00:00", shotgunGroups2: null },
    parts: [
        blankPart(1, t(6), t(9), {
            onlineStop: t(23, 59),
            holes: { frontMin: 9, frontMax: 18, backMin: null, backMax: null },
            filters: { memberships: [], customerTypes: [], transportTypes: ["Cart"] },
        }),
        blankPart(2, t(9), t(15, 21)),
        blankPart(3, t(15, 21), t(18, 24), { holes: { frontMin: 9, frontMax: 18, backMin: 9, backMax: 18 } }),
    ],
};

/** A blank schedule, for "New". */
export const NEW_SCHEDULE: TeeSchedule = {
    ...MAIN_SCHEDULE_COPY,
    id: "new",
    description: "",
    startDate: "",
    endDate: "",
    weekdays: [],
    subCourses: [],
    nineHoleBlockCount: 0,
    overrideAll: false,
    publicNotes: "",
    parts: [blankPart(1, t(7), t(18))],
};

/* ------------------------------------------------------------------ */
/*  How a part turns into tee times                                    */
/* ------------------------------------------------------------------ */

/** Today's rule: start, start + gap, … while the time is at or before the stop. */
export const teeTimes = (part: Pick<SchedulePart, "start" | "gap" | "stop" | "atTeeTimeNumber">): number[] => {
    const out: number[] = [];
    if (part.gap <= 0) return [part.start];
    for (let m = part.start; m <= part.stop; m += part.gap) {
        out.push(m);
        if (part.atTeeTimeNumber && out.length >= part.atTeeTimeNumber) break;
    }
    return out;
};

/** The last tee time a part actually makes (what "10:41" really means). */
export const lastTeeTime = (part: Pick<SchedulePart, "start" | "gap" | "stop" | "atTeeTimeNumber">) => {
    const times = teeTimes(part);
    return times[times.length - 1];
};

/** Every tee time the whole schedule makes, in order, tagged with its part. */
export const scheduleTeeTimes = (schedule: Pick<TeeSchedule, "parts">) =>
    schedule.parts.flatMap((part, i) => teeTimes(part).map((m) => ({ minutes: m, label: formatTime(m), part: i + 1 })));

/** "00:10:00" → 10 and back. Today's Gap field shows hours:minutes:seconds. */
export const gapToClock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00`;
export const clockToGap = (clock: string) => {
    const [h = "0", m = "0"] = clock.split(":");
    return Number(h) * 60 + Number(m);
};

/** "10 min", "1 hr 5 min". */
export const gapLabel = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ""}`);
