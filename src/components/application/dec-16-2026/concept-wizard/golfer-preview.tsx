"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import {
    AlertTriangle,
    Calendar,
    CalendarDate,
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
    SlashCircle01,
    Snowflake01,
    Users01,
} from "@untitledui/icons";
import { Button as AriaButton } from "react-aria-components";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
import type { FocusKey, StepId } from "./model";
import { FIELD_HELP, previewTargets } from "./model";
import type { PreviewRow, PreviewSection, PreviewView } from "./state";

const STEP_INTRO: Record<StepId, string> = {
    basics: "The club, course, days and your notes set up the top of the golfer's tee-time page.",
    "tee-times": "Each day's blocks become the golfer's list of tee times. Pick a day under the phone to see it.",
    "who-can-book": "Holes, players and tags show on every time. Carts and walking show when a golfer checks out.",
    online: "Online settings decide which times golfers can book, and when.",
    review: "This is the golfer's page for the day picked under the phone.",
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
                <span
                    data-spot-label
                    className="absolute -top-2.5 right-2 rounded-full bg-warning-solid px-1.5 py-px text-[10px] font-semibold text-white shadow-xs"
                >
                    {label}
                </span>
            )}
        </div>
    );
};

const Label = ({ children }: { children: ReactNode }) => <span className="text-[10px] font-semibold tracking-wider text-quaternary uppercase">{children}</span>;

/** One tee time, drawn like Crane's tee-time card. */
const TimeRow = ({ row, index, on }: { row: PreviewRow; index: number; on: string[] }) => {
    const card = (
        <div data-row className={cx("overflow-hidden rounded-xl bg-primary ring-1 ring-secondary", row.muted && "opacity-60")}>
            <div className="flex items-center gap-2 px-3 py-2.5">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center gap-1.5">
                        <span data-row-time className="text-md font-semibold text-primary tabular-nums">
                            {row.time}
                        </span>
                        {row.tag && (
                            <Spot id={`block-${index}-members`} on={on} className="rounded-full">
                                <span
                                    data-row-tag
                                    className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-1.5 py-px text-[10px] font-semibold text-brand-secondary ring-1 ring-brand ring-inset"
                                >
                                    <Lock01 aria-hidden="true" className="size-2.5" />
                                    {row.tag}
                                </span>
                            </Spot>
                        )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-tertiary">
                        <Spot id={`block-${index}-holes`} on={on} className="rounded-md">
                            <span data-row-holes className="flex items-center gap-1">
                                <Flag01 aria-hidden="true" className="size-3 text-fg-quaternary" />
                                {row.holes}
                            </span>
                        </Spot>
                        <Spot id={`block-${index}-players`} on={on} className="rounded-md">
                            <span data-row-players className="flex items-center gap-1">
                                <Users01 aria-hidden="true" className="size-3 text-fg-quaternary" />
                                {row.players}
                            </span>
                        </Spot>
                    </div>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
            </div>
            {row.back && (
                <Spot id={`block-${index}-back9`} on={on} className="rounded-none">
                    <div className="bg-brand-solid px-3 py-1 text-[10px] font-semibold tracking-wider text-white uppercase">Back 9</div>
                </Spot>
            )}
        </div>
    );
    return row.spot ? (
        <Spot id={`block-${index}-${row.spot}`} on={on}>
            {card}
        </Spot>
    ) : (
        card
    );
};

const Section = ({ section, on }: { section: PreviewSection; on: string[] }) => {
    const i = section.index;
    const head = (
        <Spot id={`block-${i}-head`} on={on} className="rounded-lg">
            <div className="flex items-baseline gap-2">
                <span data-section-heading className="text-md font-semibold text-primary">
                    {section.heading}
                </span>
                <span className="text-xs text-tertiary">{section.range}</span>
                <span data-section-count className="ml-auto text-[10px] font-semibold tracking-wider text-quaternary uppercase">
                    {section.staffOnly ? "Staff only" : `${section.count} open`}
                </span>
            </div>
        </Spot>
    );

    if (section.staffOnly) {
        return (
            <Spot id={`block-${i}`} on={on} className="flex flex-col gap-2">
                {head}
                <div data-staff-only className="flex items-center gap-2 rounded-xl border border-dashed border-primary px-3 py-3 text-xs text-tertiary">
                    <EyeOff aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                    Hidden from golfers. Staff book these {section.count} times.
                </div>
            </Spot>
        );
    }

    return (
        <Spot id={`block-${i}`} on={on} className="flex flex-col gap-2">
            {head}
            {(section.opensAt || section.closesAt) && (
                <div className="flex flex-wrap gap-1.5">
                    {section.opensAt && (
                        <Spot id={`block-${i}-opens`} on={on} className="rounded-full">
                            <span
                                data-opens
                                className="inline-flex items-center gap-1 rounded-full bg-warning-primary px-2 py-0.5 text-[11px] font-medium text-warning-primary"
                            >
                                <Clock aria-hidden="true" className="size-3" />
                                Opens online at {section.opensAt}
                            </span>
                        </Spot>
                    )}
                    {section.closesAt && (
                        <Spot id={`block-${i}-closes`} on={on} className="rounded-full">
                            <span
                                data-closes
                                className="inline-flex items-center gap-1 rounded-full bg-tertiary px-2 py-0.5 text-[11px] font-medium text-secondary"
                            >
                                Online until {section.closesAt}, then call the pro shop
                            </span>
                        </Spot>
                    )}
                </div>
            )}
            <Spot id={`block-${i}-rows`} on={on} className="flex flex-col gap-2">
                {section.rows.map((row, n) => (
                    <div key={row.key} className="flex flex-col gap-2">
                        <TimeRow row={row} index={i} on={on} />
                        {section.hiddenCount > 0 && n === section.rows.length - 2 && (
                            <div className="flex items-center gap-2 px-1 text-[11px] font-medium text-quaternary">
                                <span className="h-px flex-1 bg-border-secondary" />
                                {section.hiddenCount} more, every {section.gap} min
                                <span className="h-px flex-1 bg-border-secondary" />
                            </div>
                        )}
                    </div>
                ))}
            </Spot>
        </Spot>
    );
};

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

const STATUS_ICON = { "no-times": Users01, "temp-closed": Snowflake01, "season-closed": SlashCircle01 } as const;

export interface GolferPreviewProps {
    /** Everything the phone shows, from `previewFrom(state)`. The preview keeps no copy of its own. */
    view: PreviewView;
    step: StepId;
    focus: FocusKey | null;
    onOpenCrane: () => void;
    /** Picks the weekday the phone shows. */
    onPickDay: (weekday: number) => void;
}

/** "What golfers see": a small live mock of Crane's tee-time page, in a phone frame. */
export const GolferPreview = ({ view, step, focus, onOpenCrane, onPickDay }: GolferPreviewProps) => {
    const on = previewTargets(focus);
    const scrollRef = useRef<HTMLDivElement>(null);
    const help = focus ? FIELD_HELP[focus.field] : null;
    const key = on.join("|");

    // Bring the lit spot into view inside the phone.
    useEffect(() => {
        const root = scrollRef.current;
        const target = root?.querySelector<HTMLElement>("[data-lit]");
        if (!root || !target) return;
        const r = target.getBoundingClientRect();
        const c = root.getBoundingClientRect();
        if (r.top < c.top + 8 || r.bottom > c.bottom - 8) root.scrollTo({ top: root.scrollTop + r.top - c.top - 80, behavior: "smooth" });
    }, [key]);

    const StatusIcon = view.status ? STATUS_ICON[view.status.kind] : null;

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
            <div data-phone className="mx-auto w-full max-w-[340px] rounded-[44px] bg-primary-solid p-2.5 shadow-xl">
                <div className="relative overflow-hidden rounded-[36px] bg-secondary">
                    <div className="flex items-center justify-between bg-primary px-6 pt-3 pb-1 text-xs font-semibold text-primary">
                        <span>9:41</span>
                        <span className="h-5 w-20 rounded-full bg-primary-solid" />
                        <span className="tabular-nums">100%</span>
                    </div>
                    <Spot id="club" on={on} className="rounded-none">
                        <div className="flex items-center gap-2.5 border-b border-secondary bg-primary px-4 py-2.5">
                            <Menu01 aria-hidden="true" className="size-5 text-fg-secondary" />
                            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-solid text-xs font-bold text-white">
                                {view.initials}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col">
                                <span data-club className="truncate text-sm font-semibold text-primary">
                                    {view.clubName}
                                </span>
                                <span className="truncate text-[11px] text-tertiary">{view.subtitle}</span>
                            </div>
                            <ShoppingBag01 aria-hidden="true" className="size-5 text-fg-secondary" />
                        </div>
                    </Spot>
                    <div className="flex gap-4 border-b border-secondary bg-primary px-4 text-xs font-medium">
                        <span className="border-b-2 border-brand py-2 text-brand-secondary">Tee</span>
                        <span className="py-2 text-tertiary">Store</span>
                        <span className="py-2 text-tertiary">Activities</span>
                        <span className="py-2 text-tertiary">Clinics</span>
                    </div>

                    <div ref={scrollRef} data-phone-scroll className="flex h-[560px] flex-col gap-3.5 overflow-y-auto px-3.5 pt-3.5 pb-6">
                        <div className="flex flex-col gap-0.5">
                            <span className="truncate text-[10px] font-semibold tracking-widest text-brand-secondary uppercase">{view.clubName}</span>
                            <span className="text-display-xs font-bold text-primary">Tee Times</span>
                        </div>

                        <Spot id="notes" on={on} label="Notes">
                            {view.notes ? (
                                <div data-notes className="flex gap-2 rounded-xl bg-warning-primary px-3 py-2.5 text-xs text-warning-primary">
                                    <AlertTriangle aria-hidden="true" className="mt-px size-3.5 shrink-0 text-fg-warning-primary" />
                                    <span className="whitespace-pre-line">{view.notes}</span>
                                </div>
                            ) : (
                                on.includes("notes") && (
                                    <div className="rounded-xl border border-dashed border-primary px-3 py-2.5 text-xs text-quaternary">
                                        Your notes for golfers show here.
                                    </div>
                                )
                            )}
                        </Spot>

                        {view.status && StatusIcon ? (
                            <Spot id="status" on={on} className="flex flex-col gap-3">
                                <div
                                    data-status={view.status.kind}
                                    className="flex flex-col items-center gap-2 rounded-xl bg-primary px-4 py-6 text-center ring-1 ring-secondary"
                                >
                                    <span className="flex size-10 items-center justify-center rounded-full bg-brand-primary">
                                        <StatusIcon aria-hidden="true" className="size-5 text-fg-brand-primary" />
                                    </span>
                                    <span data-status-title className="text-md font-semibold text-primary">
                                        {view.status.title}
                                    </span>
                                    {view.status.detail && (
                                        <Spot id="status-reason" on={on} className="rounded-md px-1">
                                            <span data-status-detail className="text-sm text-tertiary">
                                                {view.status.detail}
                                            </span>
                                        </Spot>
                                    )}
                                </div>
                            </Spot>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 overflow-hidden rounded-xl bg-primary shadow-xs ring-1 ring-secondary">
                                    <Spot id="course" on={on} className="col-span-2 rounded-none border-b border-secondary" label="Course">
                                        <div className="flex items-center px-3 py-2">
                                            <div className="flex flex-1 flex-col">
                                                <Label>Course</Label>
                                                <span data-course className={cx("text-sm", view.course ? "text-primary" : "text-placeholder")}>
                                                    {view.course ?? "No course picked"}
                                                    {view.extraCourses > 0 && <span className="text-tertiary"> +{view.extraCourses}</span>}
                                                </span>
                                            </div>
                                            <ChevronDown aria-hidden="true" className="size-4 text-fg-quaternary" />
                                        </div>
                                    </Spot>
                                    <Spot id="filter-players" on={on} className="rounded-none border-r border-secondary">
                                        <div className="flex flex-col px-3 py-2">
                                            <Label>Players</Label>
                                            <span data-filter-players className="text-sm text-primary">
                                                {view.filterPlayers}
                                            </span>
                                        </div>
                                    </Spot>
                                    <Spot id="filter-holes" on={on} className="rounded-none">
                                        <div className="flex flex-col px-3 py-2">
                                            <Label>Holes</Label>
                                            <span data-filter-holes className="text-sm text-primary">
                                                {view.filterHoles}
                                            </span>
                                        </div>
                                    </Spot>
                                </div>

                                <Spot id="dates" on={on} label="Days">
                                    <div className="grid grid-cols-7 gap-1" role="group" aria-label="Days">
                                        {view.strip.map((d) => (
                                            <AriaButton
                                                key={d.key}
                                                data-strip-day={d.weekday}
                                                data-open={d.open || undefined}
                                                data-selected={d.selected || undefined}
                                                onPress={() => onPickDay(d.weekday)}
                                                className={cx(
                                                    "flex cursor-pointer flex-col items-center rounded-lg px-0.5 py-1.5 ring-1 outline-focus-ring ring-inset focus-visible:outline-2",
                                                    d.selected ? "bg-brand-solid text-white ring-transparent" : "bg-primary ring-secondary",
                                                )}
                                            >
                                                <span className={cx("text-[10px]", d.selected ? "text-white" : "text-tertiary")}>{d.day}</span>
                                                <span
                                                    className={cx(
                                                        "text-[11px] font-semibold whitespace-nowrap",
                                                        d.selected ? "text-white" : d.open ? "text-primary" : "text-quaternary",
                                                    )}
                                                >
                                                    {d.date.replace(/^[A-Za-z]+ /, "")}
                                                </span>
                                                <span
                                                    className={cx(
                                                        "text-[9px]",
                                                        d.selected ? "text-white" : d.open ? "text-brand-secondary" : "text-quaternary",
                                                    )}
                                                >
                                                    {d.open ? "Open" : "Closed"}
                                                </span>
                                            </AriaButton>
                                        ))}
                                    </div>
                                </Spot>

                                <Spot id="sections" on={on} className="flex flex-col gap-3.5">
                                    {view.dayClosed ? (
                                        <div
                                            data-day-closed
                                            className="flex items-center gap-2 rounded-xl border border-dashed border-primary px-3 py-4 text-sm text-tertiary"
                                        >
                                            <CalendarDate aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                                            Closed on {view.dayName}s. Pick another day.
                                        </div>
                                    ) : (
                                        view.sections.map((s) => <Section key={s.index} section={s} on={on} />)
                                    )}
                                </Spot>

                                {view.checkout && !view.dayClosed && (
                                    <div className="flex flex-col gap-2">
                                        <Label>When a golfer taps a time · Checkout</Label>
                                        <div className="flex flex-col gap-3 rounded-xl bg-primary p-3 ring-1 ring-secondary">
                                            <Spot id="checkout-players" on={on} className="flex flex-col gap-1.5 rounded-lg">
                                                <Label>Players</Label>
                                                <div data-checkout-players className="flex flex-wrap gap-1.5">
                                                    {view.checkout.players.map((n) => (
                                                        <Choice key={n} selected={n === view.checkout?.minPlayers}>
                                                            {n}
                                                        </Choice>
                                                    ))}
                                                </div>
                                            </Spot>
                                            <Spot id="checkout-holes" on={on} className="flex flex-col gap-1.5 rounded-lg">
                                                <Label>Holes</Label>
                                                <div data-checkout-holes className="flex flex-wrap gap-1.5">
                                                    {view.checkout.holes.map((h, n) => (
                                                        <Choice key={h} selected={n === (view.checkout?.holes.length ?? 0) - 1}>
                                                            {h} holes
                                                        </Choice>
                                                    ))}
                                                </div>
                                            </Spot>
                                            <Spot id="checkout-transport" on={on} className="flex flex-col gap-1.5 rounded-lg">
                                                <Label>Transportation</Label>
                                                <div data-checkout-transport className="flex flex-wrap gap-1.5">
                                                    {view.checkout.transport.map((t, n) => (
                                                        <Choice key={t} selected={n === 0}>
                                                            {t}
                                                        </Choice>
                                                    ))}
                                                </div>
                                            </Spot>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            <p className="flex items-start gap-1.5 text-xs text-quaternary">
                <Calendar aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                Showing {view.dayName}. Tap a day in the phone to switch. Built in Buck from the Crane tee-time screens; prices come from Golf › Fees.
            </p>
        </aside>
    );
};
