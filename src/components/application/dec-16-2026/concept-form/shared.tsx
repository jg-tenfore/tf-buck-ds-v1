"use client";

/**
 * Pieces both Dec 16 tee schedule concepts use: the page header with its tabs, the "10 min" gap
 * field, the live tee-time strip and a few small helpers.
 */
import { type ReactNode, useState } from "react";
import { Calendar, ChevronDown, Clock, Copy01, List, Plus, XClose } from "@untitledui/icons";
import { PageHeader } from "@/components/application/screen-kit";
import { formatTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { InputNumber } from "@/components/base/input/input-number";
import { cx } from "@/utils/cx";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** 390 → "6:30" (no AM/PM), for long runs of tee times. */
export const shortTime = (minutes: number) => `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, "0")}`;

/** A sample sunset for previews, since sunset moves through the year (invented: mid-December). */
export const SAMPLE_SUNSET = 17 * 60 + 2;

/** Every time a start and a gap make, up to the end of the day: the choices for "Last tee time". */
export const gridTimes = (start: number, gap: number, until = 23 * 60 + 59) => {
    const out: number[] = [];
    if (gap <= 0) return [start];
    for (let m = start; m <= until; m += gap) out.push(m);
    return out;
};

/** ["a", "b", "c"] → "a, b and c". */
export const listWords = (words: string[]) => (words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Tee sheet colours a part can use. Empty = no colour. */
export const PART_COLORS: { id: string; label: string; swatch: string }[] = [
    { id: "", label: "No colour", swatch: "bg-primary ring-1 ring-primary ring-inset" },
    { id: "blue", label: "Blue", swatch: "bg-utility-blue-500" },
    { id: "green", label: "Green", swatch: "bg-utility-green-500" },
    { id: "orange", label: "Orange", swatch: "bg-utility-orange-500" },
    { id: "purple", label: "Purple", swatch: "bg-utility-purple-500" },
    { id: "pink", label: "Pink", swatch: "bg-utility-pink-500" },
];

/* ------------------------------------------------------------------ */
/*  Page header: "Tee Schedules" + List / Calendar / this schedule tab  */
/* ------------------------------------------------------------------ */

export const TeeSchedulesHeader = ({ tabLabel, badge }: { tabLabel: string; badge?: ReactNode }) => (
    <>
        <PageHeader
            title="Tee Schedules"
            subtitle="The templates the daily tee sheet is generated from."
            badge={badge}
            action={
                <div className="flex items-center gap-2">
                    <Button size="md" color="secondary" iconLeading={Copy01}>
                        Clone
                    </Button>
                    <Button size="md" color="secondary" iconLeading={Plus}>
                        New schedule
                    </Button>
                </div>
            }
        />
        <div className="flex items-end gap-1 border-b border-secondary bg-primary px-6 lg:px-8">
            {[
                { label: "List", icon: List },
                { label: "Calendar", icon: Calendar },
            ].map(({ label, icon: Icon }) => (
                <button
                    key={label}
                    type="button"
                    className="flex items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm font-semibold text-quaternary transition duration-100 ease-linear hover:text-secondary"
                >
                    <Icon aria-hidden="true" className="size-4" />
                    {label}
                </button>
            ))}
            <div
                className="flex items-center gap-2 border-b-2 border-fg-brand-primary_alt px-3 py-3 text-sm font-semibold text-brand-secondary"
                aria-current="page"
            >
                {tabLabel}
                <XClose aria-hidden="true" className="size-4 text-fg-quaternary" />
            </div>
        </div>
    </>
);

/* ------------------------------------------------------------------ */
/*  Gap: "10 min" with − / + instead of "00:10:00"                      */
/* ------------------------------------------------------------------ */

export const GapField = ({
    value,
    onChange,
    label,
    hint,
    "aria-label": ariaLabel,
    size = "md",
    minValue = 1,
    className,
}: {
    value: number;
    /** @default 1 */
    minValue?: number;
    onChange: (minutes: number) => void;
    label?: string;
    hint?: ReactNode;
    "aria-label"?: string;
    size?: "sm" | "md";
    className?: string;
}) => (
    <InputNumber
        size={size}
        label={label}
        hint={hint}
        aria-label={label ? undefined : (ariaLabel ?? "Minutes between tee times")}
        value={value}
        onChange={(next) => {
            if (!Number.isNaN(next)) onChange(Math.round(next));
        }}
        minValue={minValue}
        maxValue={minValue === 0 ? 240 : 60}
        step={1}
        orientation="horizontal"
        formatOptions={{ style: "unit", unit: "minute", unitDisplay: "short" }}
        className={className}
        inputClassName="text-center tabular-nums"
    />
);

/* ------------------------------------------------------------------ */
/*  Live strip: "6:00 AM, 6:10, 6:20 … 8:50, 9:00 AM · 19 tee times"    */
/* ------------------------------------------------------------------ */

export const TeeTimeStrip = ({ times, className, note }: { times: number[]; className?: string; note?: ReactNode }) => {
    const [showAll, setShowAll] = useState(false);
    const n = times.length;
    const label = (m: number, i: number) => (i === 0 || i === n - 1 ? formatTime(m) : shortTime(m));
    const shown =
        n <= 6
            ? times.map((m, i) => label(m, i)).join(", ")
            : `${times
                  .slice(0, 3)
                  .map((m, i) => label(m, i))
                  .join(", ")} … ${times
                  .slice(-2)
                  .map((m, i) => label(m, n - 2 + i))
                  .join(", ")}`;

    return (
        <div className={cx("flex flex-col gap-2 rounded-lg bg-secondary px-3 py-2.5", className)} data-testid="tee-time-strip">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <Clock aria-hidden="true" className="size-4 shrink-0 text-fg-quaternary" />
                <span className="text-secondary tabular-nums">{n ? shown : "No tee times yet"}</span>
                <span className="text-quaternary">·</span>
                <span className="font-semibold text-primary tabular-nums" data-testid="tee-time-count">
                    {plural(n, "tee time")}
                </span>
                {n > 6 && (
                    <button
                        type="button"
                        onClick={() => setShowAll((v) => !v)}
                        className="ml-auto flex items-center gap-1 text-sm font-semibold text-brand-secondary transition duration-100 ease-linear hover:text-brand-secondary_hover"
                    >
                        {showAll ? "Hide" : "See all"}
                        <ChevronDown aria-hidden="true" className={cx("size-4 transition duration-100 ease-linear", showAll && "rotate-180")} />
                    </button>
                )}
            </div>
            {showAll && (
                <div className="flex flex-wrap gap-1">
                    {times.map((m) => (
                        <span
                            key={m}
                            className="rounded-md bg-primary px-1.5 py-0.5 text-xs font-medium text-secondary tabular-nums ring-1 ring-secondary ring-inset"
                        >
                            {formatTime(m)}
                        </span>
                    ))}
                </div>
            )}
            {note}
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  "More settings" fold                                                */
/* ------------------------------------------------------------------ */

export const MoreSettings = ({
    title = "More settings",
    summary,
    defaultOpen = false,
    children,
}: {
    title?: string;
    summary?: string;
    defaultOpen?: boolean;
    children: ReactNode;
}) => {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="border-t border-secondary pt-3">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="group flex w-full items-center gap-2 rounded-md text-left outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
            >
                <ChevronDown aria-hidden="true" className={cx("size-4 text-fg-quaternary transition duration-100 ease-linear", !open && "-rotate-90")} />
                <span className="shrink-0 text-sm font-semibold whitespace-nowrap text-secondary group-hover:text-secondary_hover">{title}</span>
                {summary && !open && <span className="truncate text-sm text-tertiary">{summary}</span>}
            </button>
            {open && <div className="mt-4 flex flex-col gap-4">{children}</div>}
        </div>
    );
};

/** A row of on/off chips (days, member types, carts). */
export const ChipToggles = ({
    options,
    selected,
    onChange,
    "aria-label": ariaLabel,
    renderLabel,
}: {
    options: string[];
    selected: string[];
    onChange: (next: string[]) => void;
    "aria-label": string;
    renderLabel?: (option: string) => ReactNode;
}) => (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-1.5">
        {options.map((o) => {
            const on = selected.includes(o);
            return (
                <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onChange(on ? selected.filter((s) => s !== o) : [...selected, o])}
                    className={cx(
                        "rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 transition duration-100 ease-linear ring-inset",
                        on ? "bg-brand-primary_alt text-brand-secondary ring-brand" : "bg-primary text-secondary ring-primary hover:bg-primary_hover",
                    )}
                >
                    {renderLabel ? renderLabel(o) : o}
                </button>
            );
        })}
    </div>
);
