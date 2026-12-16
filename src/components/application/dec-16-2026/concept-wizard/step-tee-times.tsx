"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle, Copy01, Plus, Stars01, XClose } from "@untitledui/icons";
import { WEEKDAYS } from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { InputNumber } from "@/components/base/input/input-number";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { cx } from "@/utils/cx";
import { Field } from "./field";
import { blockHeading } from "./model";
import { EXAMPLE, parseHours } from "./parse-hours";
import type { WizardState } from "./state";
import { checks, shownDay } from "./state";
import type { Recipe } from "./step-basics";
import { addBlock, applyParsed, copyDay, removeBlock, setBlock, setDayClosed, setStatus } from "./tee-time-actions";
import { ControlLabel, Group, StepHeading } from "./ui";
import type { DayBlock, ScheduleStatus } from "./week";
import { blockTimesOf, dayCount, dayParts, possibleTimesOf, slotCount } from "./week";

const STATUSES: { id: ScheduleStatus; label: string; hint: string }[] = [
    { id: "open", label: "Open with set tee times", hint: "Golfers see your tee times and book them." },
    { id: "no-times", label: "Open, no tee times", hint: 'Walk-ups only. Golfers see "No online tee times: walk-ups welcome."' },
    { id: "temp-closed", label: "Temporarily closed", hint: 'For frost, aeration or weather. Golfers see "Closed until …".' },
    { id: "season-closed", label: "Closed for the season", hint: "Golfers see when you reopen." },
];

/** One block on a day row: first tee time, last tee time (from the times the gap makes), gap. */
const BlockLine = ({ block, d, k, isLast, onState }: { block: DayBlock; d: number; k: number; isLast: boolean; onState: (recipe: Recipe) => void }) => {
    const day = WEEKDAYS[d];
    const options = possibleTimesOf(block).map((m) => ({ id: String(m), label: formatTime(m) }));
    return (
        <div data-block-line={`${d}-${k}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6.5rem_4.5rem] items-start gap-x-2">
            <Field field="firstTee" block={k} day={d} hideLine className="mx-0 px-1.5">
                <TimePicker
                    size="sm"
                    label="First tee time"
                    aria-label={`${day} block ${k + 1} first tee time`}
                    showList={false}
                    icon={null}
                    placeholder="630a"
                    value={block.start}
                    onChange={(start) => start !== null && onState((s) => setBlock(s, d, k, { start }))}
                />
            </Field>
            <Field field="lastTee" block={k} day={d} hideLine className="mx-0 px-1.5">
                <Select
                    label="Last tee time"
                    aria-label={`${day} block ${k + 1} last tee time`}
                    selectedKey={String(block.stop)}
                    onSelectionChange={(key) => key !== null && onState((s) => setBlock(s, d, k, { stop: Number(key) }))}
                    items={options}
                    popoverClassName="max-h-72"
                >
                    {(item) => <Select.Item id={item.id} label={item.label} />}
                </Select>
            </Field>
            <Field field="gap" block={k} day={d} hideLine className="mx-0 px-1.5">
                <InputNumber
                    label="Every (min)"
                    aria-label={`${day} block ${k + 1} minutes between tee times`}
                    size="sm"
                    minValue={1}
                    maxValue={60}
                    value={block.gap}
                    onChange={(gap) => Number.isFinite(gap) && gap > 0 && onState((s) => setBlock(s, d, k, { gap }))}
                />
            </Field>
            <div className="flex gap-0.5 pt-9">
                {isLast && (
                    <Button
                        size="sm"
                        color="tertiary"
                        iconLeading={Plus}
                        aria-label={`Add another block on ${day}`}
                        data-add-block={d}
                        onClick={() => onState((s) => addBlock(s, d))}
                    />
                )}
                {k > 0 && (
                    <Button
                        size="sm"
                        color="tertiary"
                        iconLeading={XClose}
                        aria-label={`Remove block ${k + 1} on ${day}`}
                        onClick={() => onState((s) => removeBlock(s, d, k))}
                    />
                )}
            </div>
        </div>
    );
};

export const StepTeeTimes = ({ state, onState }: { state: WizardState; onState: (recipe: Recipe) => void }) => {
    const [copyFrom, setCopyFrom] = useState(1);
    const parsed = state.parsed;
    const warnings = checks(state).filter((c) => c.step === "tee-times" && c.tone === "warning");
    const shown = shownDay(state);
    const shownParts = dayParts(state.schedule, state.week[shown]);
    const slots = slotCount(state.week);

    return (
        <div className="flex flex-col gap-6">
            <StepHeading
                title="Tee times"
                description="Describe your tee times in plain words, or set each day below. Each block is a first tee time, a gap and a last tee time."
            />

            {/* 1. Describe your tee times */}
            <Field field="describe">
                <ControlLabel id="describe-label">Describe your tee times</ControlLabel>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <TextArea
                        aria-labelledby="describe-label"
                        rows={2}
                        className="flex-1"
                        placeholder="Mon–Fri 7am–6pm every 10 min, closed Sundays"
                        value={state.describe}
                        onChange={(describe) => onState((s) => ({ ...s, describe }))}
                    />
                    <Button size="md" iconLeading={Stars01} data-fill onClick={() => onState((s) => applyParsed(s, parseHours(s.describe)))}>
                        Fill in tee times
                    </Button>
                </div>
                <p className="text-xs text-tertiary">
                    e.g. "{EXAMPLE}"{" "}
                    <Button size="sm" color="link-color" className="inline" onClick={() => onState((s) => ({ ...s, describe: EXAMPLE }))}>
                        Use this example
                    </Button>
                </p>
                <p className="text-sm font-medium text-secondary">Check the tee times it fills in, then continue.</p>
                {parsed && (
                    <div data-parse-result className="flex flex-col gap-2">
                        {parsed.understood.length > 0 && (
                            <div className="flex gap-2 rounded-lg bg-success-primary px-3 py-2.5 text-sm text-success-primary">
                                <CheckCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-success-primary" />
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold">What it understood</span>
                                    <ul data-understood className="list-disc pl-4">
                                        {parsed.understood.map((u) => (
                                            <li key={u}>{u}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}
                        {(parsed.unread.length > 0 || parsed.empty) && (
                            <div className="flex gap-2 rounded-lg bg-warning-primary px-3 py-2.5 text-sm text-warning-primary">
                                <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-warning-primary" />
                                <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold">{parsed.empty ? "It couldn't find any days or times" : "It couldn't read"}</span>
                                    <ul data-unread className="list-disc pl-4">
                                        {parsed.unread.map((u) => (
                                            <li key={u}>{u}</li>
                                        ))}
                                    </ul>
                                    {parsed.empty && <span>Try something like the example, or set the days below.</span>}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Field>

            {/* 2. Status */}
            <Field field="status">
                <ControlLabel id="status-label">Status</ControlLabel>
                <RadioGroup aria-labelledby="status-label" value={state.status} onChange={(v) => onState((s) => setStatus(s, v as ScheduleStatus))}>
                    {STATUSES.map((st) => (
                        <RadioButton key={st.id} value={st.id} label={st.label} hint={st.hint} data-status-option={st.id} />
                    ))}
                </RadioGroup>
            </Field>

            {(state.status === "temp-closed" || state.status === "season-closed") && (
                <div className="grid gap-x-4 sm:grid-cols-2">
                    <Field field="reopen">
                        <Input
                            label="Reopens on"
                            isRequired
                            placeholder="Jan 5, 2027"
                            value={state.closure.reopen}
                            onChange={(reopen) => onState((s) => ({ ...s, closure: { ...s.closure, reopen } }))}
                        />
                    </Field>
                    {state.status === "temp-closed" && (
                        <Field field="closedReason">
                            <Input
                                label="Short reason"
                                placeholder="Frost on the greens"
                                value={state.closure.reason}
                                onChange={(reason) => onState((s) => ({ ...s, closure: { ...s.closure, reason } }))}
                            />
                        </Field>
                    )}
                </div>
            )}

            {/* 3. The week */}
            {state.status === "open" && (
                <Group title="Days and hours" description="Tick Closed for days with no tee times. Use + for a split day or twilight.">
                    <Field field="copyDays">
                        <div className="flex flex-wrap items-end gap-3">
                            <Select
                                label="Copy a day"
                                className="w-44"
                                selectedKey={String(copyFrom)}
                                onSelectionChange={(k) => k !== null && setCopyFrom(Number(k))}
                                items={WEEKDAYS.map((d, i) => ({ id: String(i), label: d }))}
                            >
                                {(item) => <Select.Item id={item.id} label={item.label} />}
                            </Select>
                            <Button size="md" color="secondary" iconLeading={Copy01} onClick={() => onState((s) => copyDay(s, copyFrom, [1, 2, 3, 4, 5]))}>
                                Copy {WEEKDAYS[copyFrom].slice(0, 3)} to weekdays
                            </Button>
                            <Button
                                size="md"
                                color="secondary"
                                iconLeading={Copy01}
                                onClick={() => onState((s) => copyDay(s, copyFrom, [0, 1, 2, 3, 4, 5, 6]))}
                            >
                                Copy to all days
                            </Button>
                        </div>
                    </Field>

                    <ul className="mt-2 flex flex-col divide-y divide-secondary rounded-xl ring-1 ring-secondary" aria-label="Days of the week">
                        {state.week.map((day, d) => (
                            <li
                                key={WEEKDAYS[d]}
                                data-day-row={d}
                                className={cx("flex flex-col gap-3 px-4 py-3 sm:flex-row", d === shown && "bg-secondary_subtle")}
                            >
                                <div className="flex w-32 shrink-0 flex-col gap-1 pt-1">
                                    <span className="text-sm font-semibold text-primary">{WEEKDAYS[d]}</span>
                                    <Field field="dayClosed" day={d} hideLine className="-mx-1 px-1 py-1">
                                        <Checkbox label="Closed" isSelected={day.closed} onChange={(closed) => onState((s) => setDayClosed(s, d, closed))} />
                                    </Field>
                                    {!day.closed && <span className="text-xs text-tertiary">{dayCount(day)} tee times</span>}
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col gap-1">
                                    {day.closed ? (
                                        <p className="pt-1 text-sm text-quaternary">No tee times. Golfers see this day as Closed.</p>
                                    ) : (
                                        day.blocks.map((b, k) => (
                                            <BlockLine key={k} block={b} d={d} k={k} isLast={k === day.blocks.length - 1} onState={onState} />
                                        ))
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-tertiary">
                        Focus a time to see that day on the phone. The first tee time is typed (630a becomes 6:30 AM); the last tee time is picked from the
                        times the gap makes.
                    </p>
                </Group>
            )}

            {state.status === "open" && slots > 1 && (
                <Group title="Block names" description="Golfers see these as headings. Leave blank for Morning, Afternoon or Twilight.">
                    <div className="grid gap-x-4 sm:grid-cols-2">
                        {state.schedule.parts.slice(0, slots).map((p, k) => (
                            <Field key={p.id} field="blockName" block={k}>
                                <Input
                                    label={`Block ${k + 1}`}
                                    placeholder={k === 0 ? "Morning" : "Twilight"}
                                    value={p.description}
                                    onChange={(description) =>
                                        onState((s) => ({
                                            ...s,
                                            schedule: { ...s.schedule, parts: s.schedule.parts.map((x, j) => (j === k ? { ...x, description } : x)) },
                                        }))
                                    }
                                />
                            </Field>
                        ))}
                    </div>
                </Group>
            )}

            {/* 4. Counts and the live list for the day on the phone */}
            {state.status === "open" && (
                <div className="flex flex-col gap-3 rounded-lg bg-secondary p-4">
                    <ul data-day-counts className="flex flex-wrap gap-1.5" aria-label="Tee times per day">
                        {state.week.map((day, d) => (
                            <li
                                key={d}
                                className={cx(
                                    "rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset",
                                    d === shown ? "bg-brand-primary text-brand-secondary ring-brand" : "bg-primary text-secondary ring-secondary",
                                )}
                            >
                                {WEEKDAYS[d].slice(0, 3)} · {day.closed ? "Closed" : dayCount(day)}
                            </li>
                        ))}
                    </ul>
                    {state.week[shown].closed ? (
                        <p className="text-sm text-tertiary">{WEEKDAYS[shown]} is closed.</p>
                    ) : (
                        shownParts.map((p, k) => {
                            const times = blockTimesOf(p);
                            return (
                                <div key={k} data-times-list={k} className="flex flex-col gap-1.5">
                                    <p className="text-sm text-secondary">
                                        <span className="font-semibold text-primary">
                                            {WEEKDAYS[shown]} · {blockHeading(p)}:
                                        </span>{" "}
                                        {times.length} {times.length === 1 ? "tee time" : "tee times"} from {formatTime(times[0])} to{" "}
                                        {formatTime(times[times.length - 1])}, every {p.gap} min
                                    </p>
                                    <ul className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto" aria-label={`${WEEKDAYS[shown]} block ${k + 1} tee times`}>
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
                            );
                        })
                    )}
                </div>
            )}

            {warnings.map((w) => (
                <div key={w.id} role="status" className="flex gap-2 rounded-lg bg-warning-primary px-3 py-2.5 text-sm text-warning-primary">
                    <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-fg-warning-primary" />
                    <span>
                        <span className="font-semibold">{w.title}.</span> {w.detail}
                    </span>
                </div>
            ))}
        </div>
    );
};
