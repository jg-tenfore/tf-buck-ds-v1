"use client";

/**
 * Special dates, like holiday hours. Maps to today's model (see `toSchedules` in model.ts):
 * - Closed → its own one-day schedule with Override All on and no parts.
 * - Special hours → its own one-day schedule with Override All on and these blocks as parts.
 * - Normal hours → added to the weekly schedule's Additional Dates (e.g. a date past the season).
 */
import { useState } from "react";
import { CalendarDate, Plus, Trash01 } from "@untitledui/icons";
import type { SchedulePart } from "@/components/application/tee-schedules/data";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";
import { BlockRow } from "./block-row";
import { type HoursDraft, type SpecialDate, type SpecialMode, cloneBlock, hoursLine, newId, nextBlock } from "./model";

const MODES: { value: SpecialMode; label: string; hint: string }[] = [
    { value: "closed", label: "Closed", hint: "No tee times on this date." },
    { value: "special", label: "Special hours", hint: "These hours replace any other schedule on this date." },
    { value: "normal", label: "Normal hours", hint: "Use this schedule's hours, even outside its dates." },
];

export const specialLine = (s: SpecialDate) => (s.mode === "closed" ? "Closed" : s.mode === "normal" ? "Normal hours" : hoursLine(s.blocks));

/** Invented sample dates for the "Special dates" story. */
export const SAMPLE_SPECIAL = (template: SchedulePart): SpecialDate[] => [
    {
        id: "xmas-eve",
        label: "Christmas Eve",
        start: "Dec 24, 2026",
        end: "",
        mode: "special",
        blocks: [{ ...cloneBlock(template), id: "xmas-eve-0", start: 7 * 60, stop: 11 * 60 + 50, gap: 10 }],
    },
    { id: "xmas", label: "Christmas Day", start: "Dec 25, 2026", end: "", mode: "closed", blocks: [] },
    { id: "nye", label: "Course event", start: "Jan 2, 2027", end: "Jan 3, 2027", mode: "normal", blocks: [] },
];

export const SpecialDates = ({ draft, set, template }: { draft: HoursDraft; set: (patch: Partial<HoursDraft>) => void; template: SchedulePart }) => {
    const [rulesOpen, setRulesOpen] = useState<string | null>(null);
    const update = (id: string, patch: Partial<SpecialDate>) => set({ special: draft.special.map((s) => (s.id === id ? { ...s, ...patch } : s)) });

    return (
        <section className="flex flex-col gap-5 rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary" data-testid="special-dates">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold text-primary">Special dates</h2>
                    <p className="mt-0.5 text-sm text-tertiary">Holidays, events or a closed day. These win over the weekly hours.</p>
                </div>
                <Button
                    size="sm"
                    color="secondary"
                    iconLeading={Plus}
                    onClick={() => set({ special: [...draft.special, { id: newId("date"), label: "", start: "", end: "", mode: "closed", blocks: [] }] })}
                >
                    Add a date
                </Button>
            </div>

            {draft.special.length === 0 && <p className="text-sm text-tertiary">No special dates yet.</p>}

            {draft.special.map((s) => (
                <div key={s.id} className="flex flex-col gap-4 rounded-lg p-4 ring-1 ring-secondary ring-inset" data-testid="special-date">
                    <div className="flex flex-wrap items-end gap-3">
                        <Input
                            size="sm"
                            label="What's on"
                            placeholder="e.g. Christmas Day"
                            value={s.label}
                            onChange={(label) => update(s.id, { label })}
                            className="w-48"
                        />
                        <Input
                            size="sm"
                            label="Date"
                            icon={CalendarDate}
                            placeholder="Dec 25, 2026"
                            value={s.start}
                            onChange={(start) => update(s.id, { start })}
                            className="w-44"
                        />
                        <Input
                            size="sm"
                            label="Until (optional)"
                            icon={CalendarDate}
                            placeholder="One day"
                            value={s.end}
                            onChange={(end) => update(s.id, { end })}
                            className="w-44"
                        />
                        <ButtonUtility
                            icon={Trash01}
                            size="sm"
                            color="tertiary"
                            tooltip="Remove this date"
                            onClick={() => set({ special: draft.special.filter((x) => x.id !== s.id) })}
                            className="mb-0.5 ml-auto"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <div
                            role="radiogroup"
                            aria-label="Hours on this date"
                            className="inline-flex w-max rounded-lg bg-primary shadow-xs ring-1 ring-primary ring-inset"
                        >
                            {MODES.map((m, i) => (
                                <button
                                    key={m.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={s.mode === m.value}
                                    onClick={() =>
                                        update(s.id, {
                                            mode: m.value,
                                            blocks: m.value === "special" && s.blocks.length === 0 ? [nextBlock([], template)] : s.blocks,
                                        })
                                    }
                                    className={cx(
                                        "px-3 py-1.5 text-sm font-semibold transition duration-100 ease-linear",
                                        i > 0 && "border-l border-primary",
                                        i === 0 && "rounded-l-lg",
                                        i === MODES.length - 1 && "rounded-r-lg",
                                        s.mode === m.value ? "bg-active text-primary" : "text-tertiary hover:bg-primary_hover hover:text-secondary",
                                    )}
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                        <p className="text-sm text-tertiary">{MODES.find((m) => m.value === s.mode)?.hint}</p>
                    </div>

                    {s.mode === "special" && (
                        <div className="flex flex-col gap-4">
                            {s.blocks.map((b, i) => (
                                <BlockRow
                                    key={b.id}
                                    block={b}
                                    prev={s.blocks[i - 1]}
                                    label={s.label || "Special date"}
                                    onChange={(next) => update(s.id, { blocks: s.blocks.map((x, j) => (j === i ? next : x)) })}
                                    onRemove={s.blocks.length > 1 ? () => update(s.id, { blocks: s.blocks.filter((_, j) => j !== i) }) : undefined}
                                    rulesOpen={rulesOpen === b.id}
                                    onToggleRules={() => setRulesOpen(rulesOpen === b.id ? null : b.id)}
                                />
                            ))}
                            <div>
                                <Button
                                    size="sm"
                                    color="link-color"
                                    iconLeading={Plus}
                                    onClick={() => update(s.id, { blocks: [...s.blocks, nextBlock(s.blocks, template)] })}
                                >
                                    Add hours
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </section>
    );
};
