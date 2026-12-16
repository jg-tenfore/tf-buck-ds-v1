"use client";

import { AlertTriangle, Plus, Trash01 } from "@untitledui/icons";
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime } from "@/components/application/time-picker/time-picker";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { InputNumber } from "@/components/base/input/input-number";
import { Select } from "@/components/base/select/select";
import { cx } from "@/utils/cx";
import { Field } from "./field";
import { blockTimes, checks, nextBlock, possibleTimes, withTimes } from "./model";
import { CHIP_SELECTED } from "./step-basics";
import { ControlLabel, StepHeading } from "./ui";

const QUICK_GAPS = [7, 8, 9, 10, 12, 15];

const BlockCard = ({
    part,
    index,
    canRemove,
    warnings,
    onChange,
    onRemove,
}: {
    part: SchedulePart;
    index: number;
    canRemove: boolean;
    warnings: { id: string; title: string; detail: string }[];
    onChange: (next: SchedulePart) => void;
    onRemove: () => void;
}) => {
    const times = blockTimes(part);
    const options = possibleTimes(part).map((m, i) => ({ id: String(m), label: formatTime(m), supportingText: `${i + 1} ${i === 0 ? "time" : "times"}` }));
    const last = times[times.length - 1];

    return (
        <section data-block-card={index} aria-label={`Block ${index + 1}`} className="flex flex-col gap-1 rounded-xl bg-primary p-5 ring-1 ring-secondary">
            <div className="flex items-center justify-between gap-3 pb-1">
                <h3 className="text-md font-semibold text-primary">Block {index + 1}</h3>
                {canRemove && (
                    <Button size="sm" color="tertiary-destructive" iconLeading={Trash01} onClick={onRemove}>
                        Remove
                    </Button>
                )}
            </div>

            <Field field="blockName" block={index}>
                <Input
                    label="Name (optional)"
                    placeholder="Morning, Twilight…"
                    value={part.description}
                    onChange={(description) => onChange({ ...part, description })}
                />
            </Field>

            <div className="grid gap-x-4 sm:grid-cols-2">
                <Field field="firstTee" block={index}>
                    <TimePicker
                        label="First tee time"
                        showList={false}
                        placeholder="Type a time, like 630a"
                        value={part.start}
                        onChange={(start) => start !== null && onChange(withTimes(part, { start }))}
                    />
                </Field>
                <Field field="lastTee" block={index}>
                    <Select
                        label="Last tee time"
                        selectedKey={String(last)}
                        onSelectionChange={(key) => key !== null && onChange({ ...part, stop: Number(key), atTeeTimeNumber: null })}
                        items={options}
                        popoverClassName="max-h-72"
                    >
                        {(item) => <Select.Item id={item.id} label={item.label} supportingText={item.supportingText} />}
                    </Select>
                </Field>
            </div>

            <Field field="gap" block={index}>
                <ControlLabel id={`gap-label-${index}`}>Time between tee times</ControlLabel>
                <div className="flex flex-wrap items-center gap-3">
                    <ButtonGroup
                        size="sm"
                        aria-labelledby={`gap-label-${index}`}
                        selectedKeys={new Set(QUICK_GAPS.includes(part.gap) ? [String(part.gap)] : [])}
                        onSelectionChange={(keys) => {
                            const k = [...keys][0];
                            if (k !== undefined) onChange(withTimes(part, { gap: Number(k) }));
                        }}
                    >
                        {QUICK_GAPS.map((g) => (
                            <ButtonGroupItem key={g} id={String(g)} className={CHIP_SELECTED}>
                                {g} min
                            </ButtonGroupItem>
                        ))}
                    </ButtonGroup>
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-tertiary">or every</span>
                        <InputNumber
                            aria-label="Minutes between tee times"
                            size="sm"
                            className="w-24"
                            minValue={1}
                            maxValue={60}
                            value={part.gap}
                            onChange={(gap) => Number.isFinite(gap) && gap > 0 && onChange(withTimes(part, { gap }))}
                        />
                        <span className="text-sm text-tertiary">min</span>
                    </div>
                </div>
            </Field>

            <div className="mt-2 flex flex-col gap-2 rounded-lg bg-secondary p-3" data-times-list={index}>
                <p className="text-sm text-secondary">
                    <span className="font-semibold text-primary">
                        {times.length} {times.length === 1 ? "tee time" : "tee times"}
                    </span>{" "}
                    from {formatTime(times[0])} to {formatTime(last)}, every {part.gap} min
                </p>
                <ul className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto" aria-label={`Block ${index + 1} tee times`}>
                    {times.map((m, i) => (
                        <li
                            key={m}
                            className={cx(
                                "rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums ring-1 ring-inset",
                                i === 0 || i === times.length - 1
                                    ? "bg-brand-primary text-brand-secondary ring-brand"
                                    : "bg-primary text-secondary ring-secondary",
                            )}
                        >
                            {formatTime(m)}
                        </li>
                    ))}
                </ul>
            </div>

            {warnings.map((w) => (
                <div key={w.id} role="status" className="mt-2 flex gap-2 rounded-lg bg-warning-primary px-3 py-2.5 text-sm text-warning-primary">
                    <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-warning-primary" />
                    <span>
                        <span className="font-semibold">{w.title}.</span> {w.detail}
                    </span>
                </div>
            ))}
        </section>
    );
};

export const StepTeeTimes = ({ schedule, onChange }: { schedule: TeeSchedule; onChange: (next: Partial<TeeSchedule>) => void }) => {
    const all = checks(schedule).filter((c) => c.step === "tee-times");
    const setPart = (i: number, part: SchedulePart) => onChange({ parts: schedule.parts.map((p, j) => (j === i ? part : p)) });

    return (
        <div className="flex flex-col gap-5">
            <StepHeading
                title="Tee times"
                description="A block is a run of tee times. Type the first time, pick the gap, then pick the last time from the times the gap makes. Add another block for a split day or twilight."
            />

            {schedule.parts.map((part, i) => (
                <BlockCard
                    key={part.id}
                    part={part}
                    index={i}
                    canRemove={schedule.parts.length > 1}
                    warnings={all.filter((c) => c.id.endsWith(`-${i}`))}
                    onChange={(p) => setPart(i, p)}
                    onRemove={() => onChange({ parts: schedule.parts.filter((_, j) => j !== i) })}
                />
            ))}

            <div className="flex flex-col items-start gap-1">
                <Button size="md" color="secondary" iconLeading={Plus} onClick={() => onChange({ parts: [...schedule.parts, nextBlock(schedule)] })}>
                    Add another block
                </Button>
                <p className="text-xs text-tertiary">For a split day or twilight. It starts where the last block ends.</p>
            </div>
        </div>
    );
};
