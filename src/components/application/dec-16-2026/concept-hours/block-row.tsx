"use client";

import { AlertTriangle, ChevronDown, XClose } from "@untitledui/icons";
import { CUSTOMER_TYPES, MEMBERSHIPS, type SchedulePart, lastTeeTime } from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import { ChipToggles, GapField, PART_COLORS, plural } from "../concept-form/shared";
import { blockIssue, blockTimes, rulesSentence } from "./model";

/** Small warning line under a block. */
const Warn = ({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) => (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" role="status">
        <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-fg-warning-primary" />
        <span className="text-warning-primary">{children}</span>
        {action}
    </div>
);

/** One block of hours on a day (= one part): first tee time, last tee time, gap, rules. */
export const BlockRow = ({
    block,
    prev,
    label,
    onChange,
    onRemove,
    rulesOpen,
    onToggleRules,
    onRulesEverywhere,
}: {
    block: SchedulePart;
    prev?: SchedulePart;
    /** "Monday" (for field names). */
    label: string;
    onChange: (next: SchedulePart) => void;
    onRemove?: () => void;
    rulesOpen: boolean;
    onToggleRules: () => void;
    /** Copy these rules to the same block on every open day. */
    onRulesEverywhere?: () => void;
}) => {
    const set = (patch: Partial<SchedulePart>) => onChange({ ...block, ...patch });
    const times = blockTimes(block);
    const last = lastTeeTime(block);
    const offGrid = last !== undefined && last !== block.stop && !block.atTeeTimeNumber;
    const issue = blockIssue(prev, block);

    return (
        <div className="flex flex-col gap-1.5" data-testid="hours-block">
            <div className="flex flex-wrap items-start gap-2">
                <TimePicker
                    size="sm"
                    showList={false}
                    icon={null}
                    aria-label={`${label} first tee time`}
                    placeholder="First tee time"
                    value={block.start}
                    onChange={(v) => v !== null && set({ start: v })}
                    className="w-28"
                />
                <span className="pt-2 text-sm text-tertiary">to</span>
                <TimePicker
                    size="sm"
                    showList={false}
                    icon={null}
                    aria-label={`${label} last tee time`}
                    placeholder="Last tee time"
                    value={block.stop}
                    onChange={(v) => v !== null && set({ stop: v, atSunset: false, atTeeTimeNumber: null })}
                    className="w-28"
                />
                <span className="pt-2 text-sm text-tertiary">every</span>
                <GapField size="sm" aria-label={`${label} minutes between tee times`} value={block.gap} onChange={(gap) => set({ gap })} className="w-36" />
                {onRemove && <ButtonUtility icon={XClose} size="sm" color="tertiary" tooltip="Remove these hours" onClick={onRemove} className="mt-0.5" />}
            </div>

            {offGrid && last !== undefined && (
                <Warn
                    action={
                        <Button size="sm" color="link-gray" onClick={() => set({ stop: last })}>
                            Use {formatTime(last)}
                        </Button>
                    }
                >
                    Every {block.gap} min from {formatTime(block.start)} ends at {formatTime(last)}.
                </Warn>
            )}
            {issue && (
                <Warn
                    action={
                        <Button size="sm" color="link-gray" onClick={() => set({ start: issue.fixStart })}>
                            Start at {formatTime(issue.fixStart)}
                        </Button>
                    }
                >
                    {issue.text}.
                </Warn>
            )}

            <div className="flex min-w-0 items-center gap-x-2 text-sm">
                <span className="shrink-0 font-semibold text-secondary tabular-nums" data-testid="block-count">
                    {plural(times.length, "tee time")}
                </span>
                {block.description && (
                    <span className="flex shrink-0 items-center gap-1.5 font-medium text-secondary">
                        <span className="text-quaternary">·</span>
                        {block.color && <span className={cx("size-2 rounded-full", PART_COLORS.find((c) => c.id === block.color)?.swatch)} />}
                        {block.description}
                    </span>
                )}
                <span className="shrink-0 text-quaternary">·</span>
                <button
                    type="button"
                    aria-expanded={rulesOpen}
                    onClick={onToggleRules}
                    className="group flex min-w-0 items-center gap-1 rounded text-left outline-focus-ring focus-visible:outline-2"
                    data-testid="rules-link"
                >
                    <span className="truncate text-tertiary group-hover:text-secondary">{rulesSentence(block)}</span>
                    <span className="shrink-0 font-semibold text-brand-secondary group-hover:text-brand-secondary_hover">Rules</span>
                    <ChevronDown
                        aria-hidden="true"
                        className={cx("size-4 shrink-0 text-fg-brand-secondary transition duration-100 ease-linear", rulesOpen && "rotate-180")}
                    />
                </button>
            </div>

            {rulesOpen && <RulesPanel block={block} set={set} onRulesEverywhere={onRulesEverywhere} />}
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  Rules for one block                                                */
/* ------------------------------------------------------------------ */

const Segmented = <T extends string | number>({
    options,
    value,
    onChange,
    "aria-label": ariaLabel,
}: {
    options: { value: T; label: string }[];
    value: T;
    onChange: (v: T) => void;
    "aria-label": string;
}) => (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex w-max rounded-lg bg-primary shadow-xs ring-1 ring-primary ring-inset">
        {options.map((o, i) => (
            <button
                key={String(o.value)}
                type="button"
                role="radio"
                aria-checked={o.value === value}
                onClick={() => onChange(o.value)}
                className={cx(
                    "px-3 py-1.5 text-sm font-semibold transition duration-100 ease-linear",
                    i > 0 && "border-l border-primary",
                    i === 0 && "rounded-l-lg",
                    i === options.length - 1 && "rounded-r-lg",
                    o.value === value ? "bg-active text-primary" : "text-tertiary hover:bg-primary_hover hover:text-secondary",
                )}
            >
                {o.label}
            </button>
        ))}
    </div>
);

type Holes = "9" | "18" | "both";

const RulesPanel = ({
    block,
    set,
    onRulesEverywhere,
}: {
    block: SchedulePart;
    set: (patch: Partial<SchedulePart>) => void;
    onRulesEverywhere?: () => void;
}) => {
    const { frontMin, frontMax, backMin, backMax } = block.holes;
    const holes: Holes = frontMin === 9 && frontMax === 9 ? "9" : frontMin === 18 && frontMax === 18 ? "18" : "both";
    const tenthTee = backMin !== null || backMax !== null;
    const setHoles = (h: Holes, tenth: boolean) => {
        const [min, max] = h === "9" ? [9, 9] : h === "18" ? [18, 18] : [9, 18];
        set({ holes: { frontMin: min as 9 | 18, frontMax: max as 9 | 18, backMin: tenth ? (min as 9 | 18) : null, backMax: tenth ? (max as 9 | 18) : null } });
    };
    const cartOnly = block.filters.transportTypes.length === 1 && block.filters.transportTypes[0] === "Cart";

    return (
        <div className="bg-secondary_subtle mt-1 flex flex-col gap-5 rounded-xl p-4 ring-1 ring-secondary ring-inset" data-testid="rules-panel">
            <div className="flex flex-wrap items-end gap-4">
                <Input
                    size="sm"
                    label="Name on the tee sheet"
                    placeholder="Optional, like Twilight"
                    value={block.description}
                    onChange={(description) => set({ description })}
                    className="w-56"
                />
                <div role="radiogroup" aria-label="Colour on tee sheet" className="flex h-9 items-center gap-1.5">
                    {PART_COLORS.map((c) => (
                        <button
                            key={c.id || "none"}
                            type="button"
                            role="radio"
                            aria-checked={block.color === c.id}
                            aria-label={c.label}
                            title={c.label}
                            onClick={() => set({ color: c.id })}
                            className={cx(
                                "size-5 rounded-full outline-offset-2 transition duration-100 ease-linear",
                                c.swatch,
                                block.color === c.id ? "outline-2 outline-brand" : "hover:opacity-80",
                            )}
                        />
                    ))}
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <div>
                    <Label>Who can book</Label>
                    <p className="text-sm text-tertiary">Pick none to let anyone book.</p>
                </div>
                <ChipToggles
                    aria-label="Memberships"
                    options={MEMBERSHIPS}
                    selected={block.filters.memberships}
                    onChange={(memberships) => set({ filters: { ...block.filters, memberships } })}
                />
                <ChipToggles
                    aria-label="Customer types"
                    options={CUSTOMER_TYPES}
                    selected={block.filters.customerTypes}
                    onChange={(customerTypes) => set({ filters: { ...block.filters, customerTypes } })}
                />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                    <Label>Holes</Label>
                    <Segmented<Holes>
                        aria-label="Holes"
                        options={[
                            { value: "9", label: "9" },
                            { value: "18", label: "18" },
                            { value: "both", label: "9 or 18" },
                        ]}
                        value={holes}
                        onChange={(h) => setHoles(h, tenthTee)}
                    />
                    <Checkbox label="Golfers can also start on hole 10" isSelected={tenthTee} onChange={(v) => setHoles(holes, v)} />
                </div>
                <div className="flex flex-col gap-2">
                    <Label>Smallest group</Label>
                    <Segmented<number>
                        aria-label="Smallest group"
                        options={[1, 2, 3, 4].map((n) => ({ value: n, label: `${n}+` }))}
                        value={block.minPlayers}
                        onChange={(minPlayers) => set({ minPlayers })}
                    />
                </div>
            </div>

            <Toggle
                label="Cart only"
                hint="Walkers and push carts can't book these times."
                isSelected={cartOnly}
                onChange={(on) => set({ filters: { ...block.filters, transportTypes: on ? ["Cart"] : [] } })}
            />

            <div className="flex flex-col gap-2">
                <div>
                    <Label>Online booking</Label>
                    <p className="text-sm text-tertiary">When golfers can book these times online. Leave blank to match the tee times.</p>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                    <TimePicker
                        size="sm"
                        showList={false}
                        aria-label="Online from"
                        placeholder="From first tee time"
                        value={block.online}
                        onChange={(online) => set({ online })}
                        className="w-48"
                    />
                    <span className="pt-2 text-sm text-tertiary">to</span>
                    <TimePicker
                        size="sm"
                        showList={false}
                        aria-label="Online until"
                        placeholder="To last tee time"
                        value={block.onlineStop}
                        onChange={(onlineStop) => set({ onlineStop })}
                        className="w-48"
                    />
                </div>
            </div>

            {onRulesEverywhere && (
                <div className="border-t border-secondary pt-3">
                    <Button size="sm" color="link-color" onClick={onRulesEverywhere}>
                        Use these rules for the same hours on every day
                    </Button>
                </div>
            )}
        </div>
    );
};
