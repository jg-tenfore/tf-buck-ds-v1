"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import {
    AlertTriangle,
    Calendar,
    ChevronDown,
    ChevronRight,
    Clock,
    Eye,
    EyeOff,
    Flag01,
    Image01,
    Lock01,
    Menu01,
    ShoppingBag01,
    Users01,
} from "@untitledui/icons";
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { TRANSPORT_TYPES } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import type { FocusKey, StepId } from "./model";
import { FIELD_HELP, backChoices, blockHeading, blockTimes, frontChoices, onlineMode, playersRange, previewTargets } from "./model";

/* Invented club for the mock (the repo is public). */
const CLUB = { name: "Maple Ridge Golf Club", town: "Fairview", initials: "MR" };

const STEP_INTRO: Record<StepId, string> = {
    basics: "The course, the days and your notes set up the top of the golfer's tee-time page.",
    "tee-times": "Each block becomes a group of tee times. Change the first time, gap or last time and the list updates.",
    "who-can-book": "Holes, players and tags show on every time. Carts and walking show when a golfer checks out.",
    online: "Online settings decide which times golfers can book, and when.",
    review: "This is the golfer's page for the first day of the schedule.",
};

/** A spot in the mock that a field can light up. */
const Spot = ({ id, on, children, className, label }: { id: string; on: string[]; children: ReactNode; className?: string; label?: string }) => {
    const lit = on.includes(id);
    return (
        <div
            data-preview={id}
            data-lit={lit || undefined}
            className={cx(
                "relative rounded-xl transition duration-100 ease-linear",
                lit && "z-1 ring-2 ring-fg-warning-secondary ring-offset-2 ring-offset-bg-secondary",
                className,
            )}
        >
            {children}
            {lit && label && (
                <span className="absolute -top-2.5 right-2 rounded-full bg-warning-solid px-1.5 py-px text-[10px] font-semibold text-white shadow-xs">
                    {label}
                </span>
            )}
        </div>
    );
};

const parseDate = (value: string) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
};

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Five days from the schedule's start date: which ones show tee times. */
const dateStrip = (s: TeeSchedule) => {
    const start = parseDate(s.startDate) ?? new Date(2026, 11, 10);
    const end = parseDate(s.endDate);
    return Array.from({ length: 5 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const inRange = !end || d <= end;
        const open = inRange && s.weekdays.includes(LONG_DAYS[d.getDay()]);
        return { key: i, day: SHORT_DAYS[d.getDay()], date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), open };
    });
};

const holesLabel = (choices: number[]) => (choices.length === 2 ? "9 or 18 holes" : `${choices[0]} holes`);

const tagFor = (part: SchedulePart) => {
    if (part.filters.memberships.length) return "Members only";
    if (part.filters.customerTypes.length) return `${part.filters.customerTypes.join(", ")} only`;
    return null;
};

/** One tee time, drawn like Crane's tee-time card. */
const TimeRow = ({
    part,
    index,
    minutes,
    on,
    spot,
    back,
    muted,
}: {
    part: SchedulePart;
    index: number;
    minutes: number;
    on: string[];
    spot?: string;
    back?: boolean;
    muted?: boolean;
}) => {
    const tag = tagFor(part);
    const choices = back ? backChoices(part) : frontChoices(part);
    const row = (
        <div className={cx("overflow-hidden rounded-xl bg-primary ring-1 ring-secondary", muted && "opacity-60")}>
            <div className="flex items-center gap-2 px-3 py-2.5">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center gap-1.5">
                        <span className="text-md font-semibold text-primary tabular-nums">{formatTime(minutes)}</span>
                        {tag && (
                            <Spot id={`block-${index}-members`} on={on} className="rounded-full">
                                <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-1.5 py-px text-[10px] font-semibold text-brand-secondary ring-1 ring-brand ring-inset">
                                    <Lock01 aria-hidden="true" className="size-2.5" />
                                    {tag}
                                </span>
                            </Spot>
                        )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-tertiary">
                        <Spot id={`block-${index}-holes`} on={on} className="rounded-md">
                            <span className="flex items-center gap-1">
                                <Flag01 aria-hidden="true" className="size-3 text-fg-quaternary" />
                                {holesLabel(choices)}
                            </span>
                        </Spot>
                        <Spot id={`block-${index}-players`} on={on} className="rounded-md">
                            <span className="flex items-center gap-1">
                                <Users01 aria-hidden="true" className="size-3 text-fg-quaternary" />
                                {playersRange(part)}
                            </span>
                        </Spot>
                    </div>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
            </div>
            {back && (
                <Spot id={`block-${index}-back9`} on={on} className="rounded-none">
                    <div className="bg-brand-solid px-3 py-1 text-[10px] font-semibold tracking-wider text-white uppercase">Back 9</div>
                </Spot>
            )}
        </div>
    );
    return spot ? (
        <Spot id={spot} on={on}>
            {row}
        </Spot>
    ) : (
        row
    );
};

const BlockSection = ({ part, index, on }: { part: SchedulePart; index: number; on: string[] }) => {
    const times = blockTimes(part);
    const mode = onlineMode(part);
    const head = (
        <Spot id={`block-${index}-head`} on={on} className="rounded-lg">
            <div className="flex items-baseline gap-2">
                <span className="text-md font-semibold text-primary">{blockHeading(part)}</span>
                <span className="text-xs text-tertiary">
                    {formatTime(times[0])} – {formatTime(times[times.length - 1])}
                </span>
                <span className="ml-auto text-[10px] font-semibold tracking-wider text-quaternary uppercase">{times.length} open</span>
            </div>
        </Spot>
    );

    if (mode === "staff") {
        return (
            <Spot id={`block-${index}`} on={on} className="flex flex-col gap-2">
                {head}
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-primary px-3 py-3 text-xs text-tertiary">
                    <EyeOff aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                    Staff only. Golfers don't see these {times.length} times online.
                </div>
            </Spot>
        );
    }

    const opensLate = mode === "window" && part.online !== null && part.online > 0;
    const closesEarly = mode === "window" && part.onlineStop !== null && part.onlineStop < 23 * 60 + 59;
    const showBack = backChoices(part).length > 0;
    const shown = times.length > 5 ? times.slice(0, 4) : times.slice(0, -1);
    const hidden = times.length - shown.length - 1;

    return (
        <Spot id={`block-${index}`} on={on} className="flex flex-col gap-2">
            {head}
            {(opensLate || closesEarly) && (
                <div className="flex flex-wrap gap-1.5">
                    {opensLate && (
                        <Spot id={`block-${index}-opens`} on={on} className="rounded-full">
                            <span className="inline-flex items-center gap-1 rounded-full bg-warning-primary px-2 py-0.5 text-[11px] font-medium text-warning-primary">
                                <Clock aria-hidden="true" className="size-3" />
                                Opens online at {formatTime(part.online ?? 0)}
                            </span>
                        </Spot>
                    )}
                    {closesEarly && (
                        <Spot id={`block-${index}-closes`} on={on} className="rounded-full">
                            <span className="inline-flex items-center gap-1 rounded-full bg-tertiary px-2 py-0.5 text-[11px] font-medium text-secondary">
                                Online until {formatTime(part.onlineStop ?? 0)}, then call the pro shop
                            </span>
                        </Spot>
                    )}
                </div>
            )}
            <Spot id={`block-${index}-rows`} on={on} className="flex flex-col gap-2">
                {shown.map((m, i) => (
                    <div key={`${m}-${i}`} className="flex flex-col gap-2">
                        <TimeRow part={part} index={index} minutes={m} on={on} spot={i === 0 ? `block-${index}-first` : undefined} muted={opensLate} />
                        {i === 0 && showBack && <TimeRow part={part} index={index} minutes={m} on={on} back muted={opensLate} />}
                    </div>
                ))}
                {hidden > 0 && (
                    <div className="flex items-center gap-2 px-1 text-[11px] font-medium text-quaternary">
                        <span className="h-px flex-1 bg-border-secondary" />
                        {hidden} more, every {part.gap} min
                        <span className="h-px flex-1 bg-border-secondary" />
                    </div>
                )}
                {times.length > 1 && (
                    <TimeRow part={part} index={index} minutes={times[times.length - 1]} on={on} spot={`block-${index}-last`} muted={opensLate} />
                )}
            </Spot>
        </Spot>
    );
};

const Checkout = ({ part, on }: { part: SchedulePart; on: string[] }) => {
    const transport = part.filters.transportTypes.length ? TRANSPORT_TYPES.filter((t) => part.filters.transportTypes.includes(t)) : TRANSPORT_TYPES;
    const holes = Array.from(new Set([...frontChoices(part), ...backChoices(part)])).sort((a, b) => a - b);
    const minPlayers = Math.min(4, Math.max(1, part.minPlayers));
    const Choice = ({ children, selected }: { children: ReactNode; selected?: boolean }) => (
        <span
            className={cx(
                "rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
                selected ? "bg-brand-primary text-brand-secondary ring-brand" : "bg-primary text-secondary ring-primary",
            )}
        >
            {children}
        </span>
    );

    return (
        <div className="flex flex-col gap-2">
            <p className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">When a golfer taps a time · Checkout</p>
            <div className="flex flex-col gap-3 rounded-xl bg-primary p-3 ring-1 ring-secondary">
                <Spot id="checkout-players" on={on} className="flex flex-col gap-1.5 rounded-lg">
                    <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">Players</span>
                    <div className="flex flex-wrap gap-1.5">
                        {[1, 2, 3, 4]
                            .filter((n) => n >= minPlayers)
                            .map((n) => (
                                <Choice key={n} selected={n === minPlayers}>
                                    {n}
                                </Choice>
                            ))}
                    </div>
                </Spot>
                <Spot id="checkout-holes" on={on} className="flex flex-col gap-1.5 rounded-lg">
                    <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">Holes</span>
                    <div className="flex flex-wrap gap-1.5">
                        {holes.map((h, i) => (
                            <Choice key={h} selected={i === holes.length - 1}>
                                {h} holes
                            </Choice>
                        ))}
                    </div>
                </Spot>
                <Spot id="checkout-transport" on={on} className="flex flex-col gap-1.5 rounded-lg">
                    <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">Transportation</span>
                    <div className="flex flex-wrap gap-1.5">
                        {transport.map((t, i) => (
                            <Choice key={t} selected={i === 0}>
                                {t}
                            </Choice>
                        ))}
                    </div>
                </Spot>
            </div>
        </div>
    );
};

export interface GolferPreviewProps {
    schedule: TeeSchedule;
    step: StepId;
    focus: FocusKey | null;
    /** The block the Who can book / Online steps are editing. */
    activeBlock: number;
    onOpenCrane: () => void;
}

/** "What golfers see": a small live mock of Crane's tee-time page, in a phone frame. */
export const GolferPreview = ({ schedule, step, focus, activeBlock, onOpenCrane }: GolferPreviewProps) => {
    const on = previewTargets(focus);
    const scrollRef = useRef<HTMLDivElement>(null);
    const help = focus ? FIELD_HELP[focus.field] : null;
    const part = schedule.parts[Math.min(activeBlock, schedule.parts.length - 1)];
    const course = schedule.subCourses[0] ?? (schedule.forMainCourse ? "Main course" : null);
    const strip = dateStrip(schedule);
    const frontAll = schedule.parts.every((p) => frontChoices(p).length === 2);
    const minPlayers = Math.max(1, Math.min(...schedule.parts.map((p) => p.minPlayers)));
    const key = on.join("|");

    // Bring the lit spot into view inside the phone.
    useEffect(() => {
        const root = scrollRef.current;
        if (!root) return;
        const target = root.querySelector<HTMLElement>("[data-lit]");
        if (target) {
            const r = target.getBoundingClientRect();
            const c = root.getBoundingClientRect();
            if (r.top < c.top + 8 || r.bottom > c.bottom - 8) root.scrollTo({ top: root.scrollTop + r.top - c.top - 80, behavior: "smooth" });
        }
    }, [key]);

    return (
        <aside aria-label="What golfers see" className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                    <h2 className="text-md font-semibold text-primary">What golfers see</h2>
                    <p className="text-sm text-tertiary">Live mock of the Crane app and web</p>
                </div>
                <Button size="sm" color="secondary" iconLeading={Image01} onClick={onOpenCrane}>
                    See it in Crane
                </Button>
            </div>

            <div
                aria-live="polite"
                data-preview-help
                className={cx(
                    "flex min-h-14 items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ring-1 ring-inset",
                    help
                        ? help.staffOnly
                            ? "bg-secondary text-secondary ring-secondary"
                            : "bg-warning-primary text-warning-primary ring-secondary"
                        : "bg-primary text-tertiary ring-secondary",
                )}
            >
                {help?.staffOnly ? (
                    <EyeOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-quaternary" />
                ) : (
                    <Eye aria-hidden="true" className={cx("mt-0.5 size-4 shrink-0", help ? "text-fg-warning-primary" : "text-fg-quaternary")} />
                )}
                <span>{help ? (help.staffOnly ? `${help.line} Nothing changes in the preview.` : help.line) : STEP_INTRO[step]}</span>
            </div>

            {/* Phone */}
            <div className="mx-auto w-full max-w-[340px] rounded-[44px] bg-primary-solid p-2.5 shadow-xl">
                <div className="relative overflow-hidden rounded-[36px] bg-secondary">
                    <div className="flex items-center justify-between bg-primary px-6 pt-3 pb-1 text-xs font-semibold text-primary">
                        <span>9:41</span>
                        <span className="h-5 w-20 rounded-full bg-primary-solid" />
                        <span className="tabular-nums">100%</span>
                    </div>
                    <div className="flex items-center gap-2.5 border-b border-secondary bg-primary px-4 py-2.5">
                        <Menu01 aria-hidden="true" className="size-5 text-fg-secondary" />
                        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-solid text-xs font-bold text-white">{CLUB.initials}</span>
                        <div className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-sm font-semibold text-primary">{CLUB.name}</span>
                            <span className="text-[11px] text-tertiary">{CLUB.town}</span>
                        </div>
                        <ShoppingBag01 aria-hidden="true" className="size-5 text-fg-secondary" />
                    </div>
                    <div className="flex gap-4 border-b border-secondary bg-primary px-4 text-xs font-medium">
                        <span className="border-b-2 border-brand py-2 text-brand-secondary">Tee</span>
                        <span className="py-2 text-tertiary">Store</span>
                        <span className="py-2 text-tertiary">Activities</span>
                        <span className="py-2 text-tertiary">Clinics</span>
                    </div>

                    <div ref={scrollRef} data-phone-scroll className="flex h-[560px] flex-col gap-3.5 overflow-y-auto px-3.5 pt-3.5 pb-6">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] font-semibold tracking-widest text-brand-secondary uppercase">{CLUB.name}</span>
                            <span className="text-display-xs font-bold text-primary">Tee Times</span>
                        </div>

                        <Spot id="notes" on={on} label="Notes">
                            {schedule.publicNotes.trim() ? (
                                <div className="flex gap-2 rounded-xl bg-warning-primary px-3 py-2.5 text-xs text-warning-primary">
                                    <AlertTriangle aria-hidden="true" className="mt-px size-3.5 shrink-0 text-fg-warning-primary" />
                                    <span className="whitespace-pre-line">{schedule.publicNotes.trim()}</span>
                                </div>
                            ) : (
                                on.includes("notes") && (
                                    <div className="rounded-xl border border-dashed border-primary px-3 py-2.5 text-xs text-quaternary">
                                        Your notes for golfers show here.
                                    </div>
                                )
                            )}
                        </Spot>

                        <div className="grid grid-cols-2 overflow-hidden rounded-xl bg-primary shadow-xs ring-1 ring-secondary">
                            <Spot id="course" on={on} className="col-span-2 rounded-none border-b border-secondary" label="Course">
                                <div className="flex items-center px-3 py-2">
                                    <div className="flex flex-1 flex-col">
                                        <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">Course</span>
                                        <span className={cx("text-sm", course ? "text-primary" : "text-placeholder")}>
                                            {course ?? "No course picked"}
                                            {schedule.subCourses.length > 1 && <span className="text-tertiary"> +{schedule.subCourses.length - 1}</span>}
                                        </span>
                                    </div>
                                    <ChevronDown aria-hidden="true" className="size-4 text-fg-quaternary" />
                                </div>
                            </Spot>
                            <Spot id="filter-players" on={on} className="rounded-none border-r border-secondary">
                                <div className="flex flex-col px-3 py-2">
                                    <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">Players</span>
                                    <span className="text-sm text-primary">
                                        {minPlayers} {minPlayers === 1 ? "Player" : "Players"}
                                    </span>
                                </div>
                            </Spot>
                            <Spot id="filter-holes" on={on} className="rounded-none">
                                <div className="flex flex-col px-3 py-2">
                                    <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">Holes</span>
                                    <span className="text-sm text-primary">{frontAll ? "Any" : "18"}</span>
                                </div>
                            </Spot>
                        </div>

                        <Spot id="dates" on={on} label="Days">
                            <div className="grid grid-cols-5 gap-1.5">
                                {strip.map((d) => (
                                    <div
                                        key={d.key}
                                        className={cx(
                                            "flex flex-col items-center rounded-lg px-1 py-1.5 ring-1 ring-inset",
                                            d.key === 0 && d.open ? "bg-brand-solid text-white ring-transparent" : "bg-primary ring-secondary",
                                        )}
                                    >
                                        <span className={cx("text-[10px]", d.key === 0 && d.open ? "text-white" : "text-tertiary")}>{d.day}</span>
                                        <span
                                            className={cx(
                                                "text-xs font-semibold",
                                                d.key === 0 && d.open ? "text-white" : d.open ? "text-primary" : "text-quaternary",
                                            )}
                                        >
                                            {d.date}
                                        </span>
                                        <span
                                            className={cx(
                                                "text-[10px]",
                                                d.key === 0 && d.open ? "text-white" : d.open ? "text-brand-secondary" : "text-quaternary",
                                            )}
                                        >
                                            {d.open ? "Times" : "Closed"}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </Spot>

                        {schedule.parts.map((p, i) => (
                            <BlockSection key={p.id} part={p} index={i} on={on} />
                        ))}

                        {part && <Checkout part={part} on={on} />}
                    </div>
                </div>
            </div>

            <p className="flex items-start gap-1.5 text-xs text-quaternary">
                <Calendar aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                Built in Buck from the Crane tee-time screens. Prices come from Golf › Fees, so they're left off here.
            </p>
        </aside>
    );
};
