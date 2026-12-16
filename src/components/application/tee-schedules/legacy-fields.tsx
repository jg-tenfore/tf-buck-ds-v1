"use client";

import type { FC, HTMLAttributes, ReactNode } from "react";
import { useEffect, useState } from "react";
import { Calendar, Clock, Hash01, Lock01 } from "@untitledui/icons";
import type { Key } from "react-aria-components";
import { Input as AriaInput, TextField as AriaTextField } from "react-aria-components";
import { TimePicker } from "@/components/application/time-picker/time-picker";
import { Label } from "@/components/base/input/label";
import { MultiSelect } from "@/components/base/select/multi-select";
import { Select } from "@/components/base/select/select";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import type { HoleOption } from "./data";

/*
 * Field kit for the port of today's Tee Schedules editor. Every field has a label with a "?" help
 * tooltip above it, like the production screen. Kept to this folder so the port stays self-contained.
 */

/* ------------------------------------------------------------------ */
/*  Layout                                                             */
/* ------------------------------------------------------------------ */

/** Uppercase section heading outside a card: SCHEDULE, SUNRISE / SUNSET, PARTS… */
export const SectionTitle = ({ icon: Icon, children, action }: { icon: FC<{ className?: string }>; children: ReactNode; action?: ReactNode }) => (
    <div className="flex min-h-7 items-center gap-2">
        <Icon className="size-4 text-fg-secondary" aria-hidden="true" />
        <h2 className="text-xs font-semibold tracking-wider text-secondary uppercase">{children}</h2>
        {action}
    </div>
);

export const Card = ({ children, className, ...rest }: HTMLAttributes<HTMLDivElement> & { "data-part"?: number }) => (
    <div {...rest} className={cx("rounded-xl bg-primary p-4 shadow-xs ring-1 ring-secondary", className)}>
        {children}
    </div>
);

/** A titled group inside a part card (Start, Stop, Holes…), separated from the one above by a rule. */
export const SubGroup = ({
    icon: Icon,
    title,
    action,
    children,
    isFirst,
}: {
    icon: FC<{ className?: string }>;
    title: string;
    action?: ReactNode;
    children?: ReactNode;
    isFirst?: boolean;
}) => (
    <div className={cx("flex flex-col gap-4", !isFirst && "border-t border-secondary pt-4")}>
        <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Icon className="size-4 text-fg-primary" aria-hidden="true" />
                {title}
            </h4>
            {action}
        </div>
        {children}
    </div>
);

/** The field grid. Left-hand cards use 3 columns, part cards use 4. */
export const Grid = ({ cols = 3, children, className }: { cols?: 3 | 4; children: ReactNode; className?: string }) => (
    <div className={cx("grid grid-cols-1 items-end gap-y-4 sm:grid-cols-2", cols === 3 ? "gap-x-3 lg:grid-cols-3" : "gap-x-3 lg:grid-cols-4", className)}>
        {children}
    </div>
);

/* ------------------------------------------------------------------ */
/*  Fields                                                             */
/* ------------------------------------------------------------------ */

const fieldShell =
    "relative flex w-full items-center rounded-lg bg-primary shadow-xs ring-1 ring-primary ring-inset transition-shadow duration-100 ease-linear has-[input:focus]:ring-2 has-[input:focus]:ring-brand";

const inputClass =
    "m-0 w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-md text-primary outline-hidden placeholder:text-placeholder disabled:cursor-not-allowed";

/** Trailing adornments used across the legacy screen. */
export const trailing = {
    calendar: <Calendar className="size-4 text-fg-secondary" aria-hidden="true" />,
    number: <Hash01 className="size-4 text-fg-secondary" aria-hidden="true" />,
    clock: <Clock className="size-4 text-fg-secondary" aria-hidden="true" />,
    lock: <Lock01 className="size-4 text-fg-quaternary" aria-hidden="true" />,
};

interface TextProps {
    label: string;
    tooltip: string;
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    placeholder?: string;
    trailing?: ReactNode;
    isDisabled?: boolean;
    inputMode?: "text" | "numeric";
    className?: string;
}

/** A plain text field with the label + help icon above it. */
export const LegacyText = ({ label, tooltip, value, onChange, onBlur, placeholder, trailing: trail, isDisabled, inputMode, className }: TextProps) => (
    <AriaTextField value={value} onChange={onChange} onBlur={onBlur} isDisabled={isDisabled} className={cx("flex min-w-0 flex-col gap-1.5", className)}>
        <Label tooltip={tooltip}>{label}</Label>
        <div className={cx(fieldShell, isDisabled && "opacity-50")}>
            <AriaInput placeholder={placeholder} inputMode={inputMode} className={inputClass} />
            {trail && <span className="pointer-events-none flex shrink-0 items-center pr-3">{trail}</span>}
        </div>
    </AriaTextField>
);

/** Whole number (or empty) with the "#" adornment. */
export const LegacyNumber = ({
    value,
    onChange,
    showHash = true,
    ...rest
}: Omit<TextProps, "value" | "onChange" | "trailing"> & { value: number | null; onChange: (value: number | null) => void; showHash?: boolean }) => (
    <LegacyText
        {...rest}
        inputMode="numeric"
        value={value === null ? "" : String(value)}
        onChange={(text) => {
            const clean = text.replace(/[^\d]/g, "");
            onChange(clean === "" ? null : Number(clean));
        }}
        trailing={showHash ? trailing.number : undefined}
    />
);

/**
 * The "00:10:00" duration field, exactly as today: hours:minutes:seconds typed by hand. Kept as text
 * while typing; `onCommit` gets the text when the field loses focus.
 */
export const LegacyClockText = ({
    value,
    onCommit,
    ...rest
}: Omit<TextProps, "value" | "onChange" | "trailing" | "onBlur"> & { value: string; onCommit: (text: string) => void }) => {
    const [text, setText] = useState(value);
    useEffect(() => setText(value), [value]);
    return <LegacyText {...rest} value={text} onChange={setText} onBlur={() => onCommit(text)} trailing={trailing.clock} />;
};

/** Toggle under a label, with the optional padlock the production screen shows at the right. */
export const LegacyToggle = ({
    label,
    tooltip,
    isSelected,
    onChange,
    locked,
    isDisabled,
}: {
    label: string;
    tooltip: string;
    isSelected: boolean;
    onChange: (value: boolean) => void;
    locked?: boolean;
    isDisabled?: boolean;
}) => (
    <div className="flex min-w-0 flex-col gap-1.5">
        <Label tooltip={tooltip}>{label}</Label>
        <div className="flex h-10 items-center justify-between pr-3">
            <Toggle aria-label={label} isSelected={isSelected} onChange={onChange} isDisabled={isDisabled} />
            {locked && trailing.lock}
        </div>
    </div>
);

/** Today's time field: type a time or pick from a list every 15 minutes. */
export const LegacyTime = ({
    label,
    tooltip,
    value,
    onChange,
}: {
    label: string;
    tooltip: string;
    value: number | null;
    onChange: (value: number | null) => void;
}) => <TimePicker label={label} tooltip={tooltip} interval={15} value={value} onChange={onChange} className="min-w-0" />;

const HOLE_ITEMS = [
    { id: "none", label: "None" },
    { id: "9", label: "9" },
    { id: "18", label: "18" },
];

const holeToKey = (value: HoleOption) => (value === null ? "none" : String(value));
const keyToHole = (key: Key | null): HoleOption => (key === "9" ? 9 : key === "18" ? 18 : null);

/** None / 9 / 18. */
export const LegacyHoles = ({
    label,
    tooltip,
    value,
    onChange,
}: {
    label: string;
    tooltip: string;
    value: HoleOption;
    onChange: (value: HoleOption) => void;
}) => (
    <Select
        label={label}
        tooltip={tooltip}
        items={HOLE_ITEMS}
        selectedKey={holeToKey(value)}
        onSelectionChange={(key) => onChange(keyToHole(key))}
        className="min-w-0"
    >
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
    </Select>
);

/** Multi-select that shows the picked names joined by commas ("East Course, West Course"), like today. */
export const LegacyMulti = ({
    label,
    tooltip,
    options,
    value,
    onChange,
}: {
    label: string;
    tooltip: string;
    options: string[];
    value: string[];
    onChange: (value: string[]) => void;
}) => (
    <MultiSelect
        label={label}
        tooltip={tooltip}
        items={options.map((o) => ({ id: o, label: o }))}
        selectedKeys={new Set(value)}
        onSelectionChange={(keys) => {
            const picked = keys === "all" ? options : options.filter((o) => keys.has(o));
            onChange(picked);
        }}
        showFooter={false}
        showSearch={false}
        selectedCountFormatter={() => options.filter((o) => value.includes(o)).join(", ")}
        className="min-w-0"
    >
        {(item) => <MultiSelect.Item id={item.id}>{item.label}</MultiSelect.Item>}
    </MultiSelect>
);
