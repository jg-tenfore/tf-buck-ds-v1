"use client";

import { AlertTriangle, Trash01 } from "@untitledui/icons";
import {
    CUSTOMER_TYPES,
    type HoleOption,
    MEMBERSHIPS,
    type SchedulePart,
    TRANSPORT_TYPES,
    lastTeeTime,
    teeTimes,
} from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { InputNumber } from "@/components/base/input/input-number";
import { Label } from "@/components/base/input/label";
import { NativeSelect } from "@/components/base/select/select-native";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import { ChipToggles, GapField, MoreSettings, PART_COLORS, SAMPLE_SUNSET, TeeTimeStrip, gridTimes, plural } from "./shared";

/* ------------------------------------------------------------------ */
/*  The tee times a part really makes                                  */
/* ------------------------------------------------------------------ */

/**
 * Same rule as today (`teeTimes` in data.ts). "Stop at sunset" previews with a sample sunset, and
 * "stop after N tee times" ignores the stop time.
 */
export const partTimes = (part: SchedulePart) => {
    if (part.atTeeTimeNumber) return teeTimes({ ...part, stop: 23 * 60 + 59 });
    if (part.atSunset) return teeTimes({ ...part, stop: SAMPLE_SUNSET });
    return teeTimes(part);
};

/* ------------------------------------------------------------------ */
/*  Holes: 4 min/max selects → 2 plain choices                          */
/* ------------------------------------------------------------------ */

type HoleChoice = "unset" | "9" | "18" | "9-18";

const HOLE_OPTIONS: { label: string; value: HoleChoice }[] = [
    { label: "Not set", value: "unset" },
    { label: "9 holes", value: "9" },
    { label: "18 holes", value: "18" },
    { label: "9 or 18 holes", value: "9-18" },
];

const toChoice = (min: HoleOption, max: HoleOption): HoleChoice =>
    min === null && max === null ? "unset" : min === 9 && max === 9 ? "9" : min === 18 && max === 18 ? "18" : "9-18";

const fromChoice = (c: HoleChoice): [HoleOption, HoleOption] => (c === "unset" ? [null, null] : c === "9" ? [9, 9] : c === "18" ? [18, 18] : [9, 18]);

/* ------------------------------------------------------------------ */
/*  Part card                                                          */
/* ------------------------------------------------------------------ */

const LAST_SUNSET = "sunset";
const LAST_COUNT = "count";

export const PartCard = ({
    part,
    index,
    onChange,
    onRemove,
}: {
    part: SchedulePart;
    index: number;
    onChange: (next: SchedulePart) => void;
    onRemove?: () => void;
}) => {
    const set = (patch: Partial<SchedulePart>) => onChange({ ...part, ...patch });
    const times = partTimes(part);
    const last = lastTeeTime(part);

    const lastValue = part.atTeeTimeNumber ? LAST_COUNT : part.atSunset ? LAST_SUNSET : last === undefined ? "" : String(last);
    const lastOptions = [
        ...(last === undefined ? [{ label: "Pick a time", value: "" }] : []),
        ...gridTimes(part.start, part.gap).map((m) => ({ label: formatTime(m), value: String(m) })),
        { label: "Stop at sunset", value: LAST_SUNSET },
        { label: "Stop after a number of tee times", value: LAST_COUNT },
    ];

    const front = toChoice(part.holes.frontMin, part.holes.frontMax);
    const back = toChoice(part.holes.backMin, part.holes.backMax);

    return (
        <section
            className="flex flex-col gap-5 rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary"
            aria-label={`Part ${index + 1}`}
            data-testid={`part-${index + 1}`}
        >
            {/* Header: number, optional name, colour, remove */}
            <div className="flex flex-wrap items-end gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <h3 className="text-md font-semibold text-primary">Part {index + 1}</h3>
                    <Input
                        size="sm"
                        aria-label={`Part ${index + 1} name`}
                        placeholder="Name it (optional), like Morning or Twilight"
                        value={part.description}
                        onChange={(v) => set({ description: v })}
                    />
                </div>
                <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-secondary">Colour on tee sheet</span>
                    <div role="radiogroup" aria-label="Colour on tee sheet" className="flex h-9 items-center gap-1.5">
                        {PART_COLORS.map((c) => (
                            <button
                                key={c.id || "none"}
                                type="button"
                                role="radio"
                                aria-checked={part.color === c.id}
                                aria-label={c.label}
                                title={c.label}
                                onClick={() => set({ color: c.id })}
                                className={cx(
                                    "size-6 rounded-full outline-offset-2 transition duration-100 ease-linear",
                                    c.swatch,
                                    part.color === c.id ? "outline-2 outline-brand" : "hover:opacity-80",
                                )}
                            />
                        ))}
                    </div>
                </div>
                {onRemove && <ButtonUtility icon={Trash01} size="sm" color="tertiary" tooltip={`Remove Part ${index + 1}`} onClick={onRemove} />}
            </div>

            {/* Start · gap · last */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 [&>*]:min-w-0">
                <div className="flex flex-col gap-2">
                    <TimePicker
                        showList={false}
                        label="First tee time"
                        hint="Type it, like 630a or 6:51"
                        placeholder="e.g. 6:00 AM"
                        value={part.start}
                        isDisabled={part.atSunrise}
                        onChange={(v) => v !== null && set({ start: v })}
                    />
                    {index === 0 && <Checkbox label="Start at sunrise" isSelected={part.atSunrise} onChange={(v) => set({ atSunrise: v })} />}
                </div>
                <GapField label="Time between tee times" hint="In minutes" value={part.gap} onChange={(gap) => set({ gap })} />
                <div className="flex flex-col gap-2">
                    <NativeSelect
                        label="Last tee time"
                        aria-label="Last tee time"
                        selectClassName="w-full min-w-0"
                        hint="Only times your gap makes"
                        options={lastOptions}
                        value={lastValue}
                        onChange={(e) => {
                            const v = e.target.value;
                            if (v === LAST_SUNSET) set({ atSunset: true, atTeeTimeNumber: null });
                            else if (v === LAST_COUNT) set({ atSunset: false, atTeeTimeNumber: Math.max(1, times.length) });
                            else if (v) set({ stop: Number(v), atSunset: false, atTeeTimeNumber: null });
                        }}
                    />
                    {part.atTeeTimeNumber !== null && (
                        <InputNumber
                            size="sm"
                            aria-label="How many tee times"
                            value={part.atTeeTimeNumber}
                            minValue={1}
                            maxValue={200}
                            onChange={(n) => !Number.isNaN(n) && set({ atTeeTimeNumber: n })}
                            formatOptions={{ maximumFractionDigits: 0 }}
                        />
                    )}
                </div>
            </div>

            <TeeTimeStrip
                times={times}
                note={
                    part.atSunset ? (
                        <p className="text-xs text-tertiary">Sunset moves through the year. This preview uses {formatTime(SAMPLE_SUNSET)} (mid-December).</p>
                    ) : undefined
                }
            />

            {/* Online booking (Part 1 only today) */}
            {index === 0 && (
                <div className="flex flex-col gap-1.5">
                    <Label>Online booking</Label>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <TimePicker
                            showList={false}
                            aria-label="Online from"
                            placeholder={`From ${formatTime(part.start)}`}
                            value={part.online}
                            onChange={(v) => set({ online: v })}
                        />
                        <TimePicker
                            showList={false}
                            aria-label="Online until"
                            placeholder="Until the last tee time"
                            value={part.onlineStop}
                            onChange={(v) => set({ onlineStop: v })}
                        />
                    </div>
                    <p className="text-sm text-tertiary">When golfers can book these times online. Leave blank to match the tee times.</p>
                </div>
            )}

            {/* Holes + players */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <NativeSelect
                    label="Starting on hole 1"
                    options={HOLE_OPTIONS}
                    value={front}
                    onChange={(e) => {
                        const [frontMin, frontMax] = fromChoice(e.target.value as HoleChoice);
                        set({ holes: { ...part.holes, frontMin, frontMax } });
                    }}
                />
                <NativeSelect
                    label="Starting on hole 10"
                    options={HOLE_OPTIONS}
                    value={back}
                    onChange={(e) => {
                        const [backMin, backMax] = fromChoice(e.target.value as HoleChoice);
                        set({ holes: { ...part.holes, backMin, backMax } });
                    }}
                />
                <InputNumber
                    label="Smallest group"
                    hint="Fewest players per booking"
                    value={part.minPlayers}
                    minValue={1}
                    maxValue={4}
                    onChange={(n) => !Number.isNaN(n) && set({ minPlayers: n })}
                    formatOptions={{ maximumFractionDigits: 0 }}
                />
            </div>

            {/* Who can book */}
            <div className="flex flex-col gap-3">
                <div>
                    <Label>Who can book</Label>
                    <p className="mt-0.5 text-sm text-tertiary">Leave a row empty to allow everyone.</p>
                </div>
                <FilterRow
                    label="Memberships"
                    options={MEMBERSHIPS}
                    selected={part.filters.memberships}
                    onChange={(memberships) => set({ filters: { ...part.filters, memberships } })}
                />
                <FilterRow
                    label="Customer types"
                    options={CUSTOMER_TYPES}
                    selected={part.filters.customerTypes}
                    onChange={(customerTypes) => set({ filters: { ...part.filters, customerTypes } })}
                />
                <FilterRow
                    label="How they get around"
                    options={TRANSPORT_TYPES}
                    selected={part.filters.transportTypes}
                    onChange={(transportTypes) => set({ filters: { ...part.filters, transportTypes } })}
                />
                <Toggle
                    label="These rules are for online bookings only"
                    hint="Staff can still book anyone at the counter."
                    isSelected={part.restrictOnlineOnly}
                    onChange={(v) => set({ restrictOnlineOnly: v })}
                />
            </div>

            <MoreSettings
                summary={`Shotgun groups${part.autoBlocks ? ", auto blocks" : ""}, sales quotas${part.salesQuotas.length ? ` (${part.salesQuotas.length})` : ""}`}
            >
                <InputNumber
                    label="Shotgun groups"
                    hint="Leave blank unless this part is a shotgun start."
                    value={part.shotgunGroups ?? Number.NaN}
                    minValue={1}
                    onChange={(n) => set({ shotgunGroups: Number.isNaN(n) ? null : n })}
                    formatOptions={{ maximumFractionDigits: 0 }}
                    className="sm:w-1/2"
                />
                {part.autoBlocks && (
                    <div className="flex flex-col gap-3">
                        <div>
                            <Label>Block tee times near sunset</Label>
                            <p className="mt-0.5 text-sm text-tertiary">Stops golfers booking times too late to finish.</p>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <InputNumber
                                label="Minutes before sunset"
                                value={part.autoBlocks.minutesBeforeSunset ?? Number.NaN}
                                minValue={0}
                                onChange={(n) => set({ autoBlocks: { ...part.autoBlocks!, minutesBeforeSunset: Number.isNaN(n) ? null : n } })}
                                formatOptions={{ maximumFractionDigits: 0 }}
                            />
                            <InputNumber
                                label="Or tee times before sunset"
                                value={part.autoBlocks.teeTimesBeforeSunset ?? Number.NaN}
                                minValue={0}
                                onChange={(n) => set({ autoBlocks: { ...part.autoBlocks!, teeTimesBeforeSunset: Number.isNaN(n) ? null : n } })}
                                formatOptions={{ maximumFractionDigits: 0 }}
                            />
                        </div>
                        <Toggle
                            label="Staff can't reserve blocked times either"
                            isSelected={part.autoBlocks.disableReserve}
                            onChange={(v) => set({ autoBlocks: { ...part.autoBlocks!, disableReserve: v } })}
                        />
                    </div>
                )}
                <div className="flex flex-col gap-2">
                    <div>
                        <Label>Sales quotas</Label>
                        <p className="mt-0.5 text-sm text-tertiary">Hold some times for a sales channel or group.</p>
                    </div>
                    {part.salesQuotas.map((q, i) => (
                        <div key={i} className="flex items-center gap-2">
                            <Input
                                size="sm"
                                aria-label="Quota name"
                                placeholder="Name"
                                value={q.label}
                                onChange={(label) => set({ salesQuotas: part.salesQuotas.map((x, j) => (j === i ? { ...x, label } : x)) })}
                            />
                            <InputNumber
                                size="sm"
                                aria-label="Quota amount"
                                value={q.amount}
                                minValue={0}
                                onChange={(amount) =>
                                    !Number.isNaN(amount) && set({ salesQuotas: part.salesQuotas.map((x, j) => (j === i ? { ...x, amount } : x)) })
                                }
                                className="w-32"
                            />
                            <ButtonUtility
                                icon={Trash01}
                                size="xs"
                                color="tertiary"
                                tooltip="Remove quota"
                                onClick={() => set({ salesQuotas: part.salesQuotas.filter((_, j) => j !== i) })}
                            />
                        </div>
                    ))}
                    <div>
                        <Button size="sm" color="link-color" onClick={() => set({ salesQuotas: [...part.salesQuotas, { label: "", amount: 0 }] })}>
                            + Add a quota
                        </Button>
                    </div>
                </div>
            </MoreSettings>
        </section>
    );
};

const FilterRow = ({ label, options, selected, onChange }: { label: string; options: string[]; selected: string[]; onChange: (next: string[]) => void }) => (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
        <span className="w-40 shrink-0 pt-1.5 text-sm text-tertiary">{label}</span>
        <ChipToggles aria-label={label} options={options} selected={selected} onChange={onChange} />
    </div>
);

/* ------------------------------------------------------------------ */
/*  Between two parts: flag a repeated time or a too-short gap          */
/* ------------------------------------------------------------------ */

export const PartJoin = ({
    prev,
    next,
    prevIndex,
    onFixPrev,
    onFixNext,
}: {
    prev: SchedulePart;
    next: SchedulePart;
    prevIndex: number;
    onFixPrev: (stop: number) => void;
    onFixNext: (start: number) => void;
}) => {
    const prevTimes = partTimes(prev);
    const last = prevTimes[prevTimes.length - 1];
    if (last === undefined) return null;
    const diff = next.start - last;
    const a = `Part ${prevIndex + 1}`;
    const b = `Part ${prevIndex + 2}`;

    if (diff >= Math.min(prev.gap, next.gap)) {
        return (
            <p className="px-2 text-center text-xs text-quaternary">
                {plural(diff, "min")} between {a}&apos;s last tee time and {b}
            </p>
        );
    }

    const message =
        diff < 0
            ? `${a} runs to ${formatTime(last)}, after ${b} starts at ${formatTime(next.start)}.`
            : diff === 0
              ? `${formatTime(last)} is in both ${a} and ${b}.`
              : `Only ${plural(diff, "min")} between ${formatTime(last)} (${a}) and ${formatTime(next.start)} (${b}).`;

    return (
        <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-warning-primary px-3 py-2 text-sm"
            role="status"
            data-testid="part-join-warning"
        >
            <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-fg-warning-primary" />
            <span className="text-warning-primary">{message}</span>
            <span className="ml-auto flex gap-3">
                {diff <= 0 && prevTimes.length > 1 && (
                    <Button size="sm" color="link-gray" onClick={() => onFixPrev(next.start - 1)}>
                        End {a} at {formatTime(prevTimes.filter((m) => m < next.start).pop() ?? last)}
                    </Button>
                )}
                <Button size="sm" color="link-gray" onClick={() => onFixNext(last + prev.gap)}>
                    Start {b} at {formatTime(last + prev.gap)}
                </Button>
            </span>
        </div>
    );
};
