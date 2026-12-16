/**
 * The wizard's one source of truth, and the selectors that read it. The golfer preview is drawn
 * only from `previewFrom(state)`, so it can't drift from the form.
 */
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { TRANSPORT_TYPES, WEEKDAYS, gapLabel } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";
import type { StepId } from "./model";
import { backChoices, blockHeading, frontChoices, onlineMode, playersRange } from "./model";
import type { ParseResult } from "./parse-hours";
import type { Closure, ScheduleStatus, Week } from "./week";
import { END_OF_DAY, blockTimesOf, dayParts, daysLabel, groupByHours, openDays, weekFromSchedule, withSlots } from "./week";

export interface WizardState {
    /** Basics, plus the settings each block slot shares (`parts[k]` for the k-th block of a day). */
    schedule: TeeSchedule;
    /** The club name golfers see at the top of Crane. Comes from club settings. */
    clubName: string;
    week: Week;
    status: ScheduleStatus;
    closure: Closure;
    /** "Describe your tee times" text and what the parser made of it. */
    describe: string;
    parsed: ParseResult | null;
    /** The weekday the phone shows; null = the weekday of the first day in the date range. */
    previewDay: number | null;
    /** The block slot Who can book / Online booking are editing. */
    activeBlock: number;
}

export const initialState = (
    schedule: TeeSchedule,
    extra: Partial<Pick<WizardState, "status" | "closure" | "describe" | "parsed" | "clubName" | "week">> = {},
): WizardState => {
    const week = extra.week ?? weekFromSchedule(schedule);
    return {
        schedule: withSlots(structuredClone(schedule), week),
        clubName: extra.clubName ?? "Maple Ridge Golf Club",
        week,
        status: extra.status ?? "open",
        closure: extra.closure ?? { reopen: "", reason: "" },
        describe: extra.describe ?? "",
        parsed: extra.parsed ?? null,
        previewDay: null,
        activeBlock: 0,
    };
};

/** Keeps derived bits of the schedule (its weekdays, enough slot settings) in step with the week. */
export const normalize = (s: WizardState): WizardState => {
    const schedule = withSlots({ ...s.schedule, weekdays: openDays(s.week) }, s.week);
    return { ...s, schedule };
};

export const parseDate = (value: string) => {
    const d = new Date(value);
    return value.trim() && !Number.isNaN(d.getTime()) ? d : null;
};

const FALLBACK_START = new Date(2026, 11, 17);

/** The weekday the phone shows. */
export const shownDay = (s: WizardState) => s.previewDay ?? (parseDate(s.schedule.startDate) ?? FALLBACK_START).getDay();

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

export const checks = (s: WizardState): Check[] => {
    const out: Check[] = [];
    const sc = s.schedule;
    if (!sc.description.trim())
        out.push({ id: "name", tone: "error", title: "Add a name", detail: "Staff use it to find this schedule later.", step: "basics" });
    if (!sc.subCourses.length && !sc.forMainCourse)
        out.push({ id: "courses", tone: "error", title: "Pick at least one course", detail: "Golfers need a course to book.", step: "basics" });
    if (!sc.startDate.trim() || !sc.endDate.trim())
        out.push({ id: "dates", tone: "error", title: "Add the first and last day", detail: "The schedule needs days to run on.", step: "basics" });

    if (s.status === "temp-closed" || s.status === "season-closed") {
        if (!parseDate(s.closure.reopen))
            out.push({ id: "reopen", tone: "error", title: "Add the reopen date", detail: 'Golfers see "Closed until …" with this date.', step: "tee-times" });
        return out;
    }
    if (s.status === "no-times") return out;

    if (!openDays(s.week).length)
        out.push({
            id: "no-days",
            tone: "error",
            title: "Every day is closed",
            detail: "Open at least one day, or pick a different status.",
            step: "tee-times",
        });

    groupByHours(s.week).forEach((g, n) => {
        g.blocks.forEach((b, k) => {
            const prev = g.blocks[k - 1];
            if (!prev) return;
            const label = daysLabel(g.days);
            if (b.start <= prev.stop) {
                out.push({
                    id: `overlap-${n}-${k}`,
                    tone: "warning",
                    title: `${label}: blocks ${k} and ${k + 1} overlap`,
                    detail:
                        b.start === prev.stop
                            ? `Both have a ${formatTime(b.start)} tee time, so golfers would see it twice.`
                            : `Block ${k + 1} starts at ${formatTime(b.start)}, before block ${k} ends at ${formatTime(prev.stop)}.`,
                    step: "tee-times",
                });
            } else if (b.start - prev.stop < Math.min(prev.gap, b.gap)) {
                out.push({
                    id: `tight-${n}-${k}`,
                    tone: "warning",
                    title: `${label}: only ${gapLabel(b.start - prev.stop)} between blocks ${k} and ${k + 1}`,
                    detail: `${formatTime(prev.stop)} and ${formatTime(b.start)} are closer than your gap. Groups may stack up on the first tee.`,
                    step: "tee-times",
                });
            }
        });
    });

    const used = s.schedule.parts.slice(0, Math.max(1, ...s.week.map((d) => (d.closed ? 0 : d.blocks.length))));
    if (used.every((p) => p.restrictOnlineOnly))
        out.push({ id: "all-staff", tone: "warning", title: "Golfers can't book any time online", detail: "Every block is staff only.", step: "online" });
    return out;
};

/* ------------------------------------------------------------------ */
/*  The golfer preview, derived                                        */
/* ------------------------------------------------------------------ */

export interface PreviewRow {
    key: string;
    time: string;
    spot: "first" | "last" | null;
    back: boolean;
    holes: string;
    players: string;
    tag: string | null;
    muted: boolean;
}

export interface PreviewSection {
    index: number;
    heading: string;
    range: string;
    count: number;
    staffOnly: boolean;
    opensAt: string | null;
    closesAt: string | null;
    rows: PreviewRow[];
    hiddenCount: number;
    gap: number;
}

export interface PreviewView {
    clubName: string;
    initials: string;
    subtitle: string;
    course: string | null;
    extraCourses: number;
    notes: string | null;
    status: { kind: Exclude<ScheduleStatus, "open">; title: string; detail: string | null } | null;
    strip: { key: number; weekday: number; day: string; date: string; open: boolean; selected: boolean }[];
    dayName: string;
    dayClosed: boolean;
    filterPlayers: string;
    filterHoles: string;
    sections: PreviewSection[];
    checkout: { players: number[]; minPlayers: number; holes: number[]; transport: string[] } | null;
}

const holesLabel = (choices: number[]) => (choices.length === 2 ? "9 or 18 holes" : `${choices[0]} holes`);

const tagFor = (part: SchedulePart) => {
    if (part.filters.memberships.length) return "Members only";
    if (part.filters.customerTypes.length) return `${part.filters.customerTypes.join(", ")} only`;
    return null;
};

const longDate = (value: string) => {
    const d = parseDate(value);
    return d ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "a date to be set";
};

const sectionFor = (part: SchedulePart, index: number): PreviewSection => {
    const times = blockTimesOf(part);
    const mode = onlineMode(part);
    const opensAt = mode === "window" && part.online !== null && part.online > 0 ? formatTime(part.online) : null;
    const closesAt = mode === "window" && part.onlineStop !== null && part.onlineStop < END_OF_DAY ? formatTime(part.onlineStop) : null;
    const tag = tagFor(part);
    const players = playersRange(part);
    const row = (m: number, i: number, spot: PreviewRow["spot"], back = false): PreviewRow => ({
        key: `${m}-${i}${back ? "-b" : ""}`,
        time: formatTime(m),
        spot,
        back,
        holes: holesLabel(back ? backChoices(part) : frontChoices(part)),
        players,
        tag,
        muted: opensAt !== null,
    });
    const shown = times.length > 5 ? times.slice(0, 4) : times.slice(0, -1);
    const rows: PreviewRow[] = [];
    shown.forEach((m, i) => {
        rows.push(row(m, i, i === 0 ? "first" : null));
        if (i === 0 && backChoices(part).length) rows.push(row(m, i, null, true));
    });
    if (times.length > 1) rows.push(row(times[times.length - 1], times.length - 1, "last"));
    else if (times.length === 1) rows.push(row(times[0], 0, "first"));
    return {
        index,
        heading: blockHeading(part),
        range: `${formatTime(times[0])} – ${formatTime(times[times.length - 1])}`,
        count: times.length,
        staffOnly: mode === "staff",
        opensAt,
        closesAt,
        rows: mode === "staff" ? [] : rows,
        hiddenCount: Math.max(0, times.length - shown.length - 1),
        gap: part.gap,
    };
};

/** Everything the phone shows, from the wizard state alone. */
export const previewFrom = (s: WizardState): PreviewView => {
    const sc = s.schedule;
    const start = parseDate(sc.startDate) ?? FALLBACK_START;
    const end = parseDate(sc.endDate);
    const dayIdx = shownDay(s);
    const day = s.week[dayIdx];
    const isOpen = s.status === "open";
    const parts = isOpen ? dayParts(sc, day) : [];
    const course = sc.subCourses[0] ?? (sc.forMainCourse ? "Main course" : null);
    const club = s.clubName.trim() || "Your club";
    const words = club.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));

    const strip = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const inRange = !end || d <= end;
        return {
            key: i,
            weekday: d.getDay(),
            day: d.toLocaleDateString("en-US", { weekday: "short" }),
            date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
            open: isOpen && inRange && !s.week[d.getDay()].closed,
            selected: false,
        };
    });
    const sel = strip.find((x) => x.weekday === dayIdx);
    if (sel) sel.selected = true;

    let status: PreviewView["status"] = null;
    if (s.status === "no-times")
        status = { kind: "no-times", title: "No online tee times: walk-ups welcome.", detail: "Come to the pro shop and we'll get you out." };
    if (s.status === "temp-closed")
        status = { kind: "temp-closed", title: `Closed until ${longDate(s.closure.reopen)}`, detail: s.closure.reason.trim() || null };
    if (s.status === "season-closed") status = { kind: "season-closed", title: "Closed for the season", detail: `Reopens ${longDate(s.closure.reopen)}.` };

    const active = parts[Math.min(s.activeBlock, parts.length - 1)] ?? null;
    const frontHoles = new Set(parts.flatMap((p) => frontChoices(p)));
    const minPlayers = parts.length ? Math.max(1, Math.min(...parts.map((p) => p.minPlayers))) : 1;

    return {
        clubName: club,
        initials: (words.length > 1 ? words[0][0] + words[1][0] : club.slice(0, 2)).toUpperCase(),
        subtitle: course ?? "No course picked",
        course,
        extraCourses: Math.max(0, sc.subCourses.length - 1),
        notes: sc.publicNotes.trim() || null,
        status,
        strip,
        dayName: WEEKDAYS[dayIdx],
        dayClosed: isOpen && day.closed,
        filterPlayers: `${minPlayers} ${minPlayers === 1 ? "Player" : "Players"}`,
        filterHoles: frontHoles.size === 1 ? `${[...frontHoles][0]} holes` : "Any",
        sections: parts.map(sectionFor),
        checkout: active
            ? {
                  players: [1, 2, 3, 4].filter((n) => n >= Math.min(4, Math.max(1, active.minPlayers))),
                  minPlayers: Math.min(4, Math.max(1, active.minPlayers)),
                  holes: Array.from(new Set([...frontChoices(active), ...backChoices(active)])).sort((a, b) => a - b),
                  transport: active.filters.transportTypes.length ? TRANSPORT_TYPES.filter((t) => active.filters.transportTypes.includes(t)) : TRANSPORT_TYPES,
              }
            : null,
    };
};
