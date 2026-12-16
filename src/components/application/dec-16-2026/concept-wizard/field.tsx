"use client";

import type { ReactNode } from "react";
import { createContext, useContext } from "react";
import { Eye, EyeOff } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import type { FieldName, FocusKey } from "./model";
import { FIELD_HELP } from "./model";

export const FocusContext = createContext<{ focus: FocusKey | null; setFocus: (focus: FocusKey | null) => void }>({
    focus: null,
    setFocus: () => {},
});

export const isFocused = (focus: FocusKey | null, field: FieldName, block?: number, day?: number) =>
    focus?.field === field && (block === undefined || focus.block === block) && (day === undefined || focus.day === day);

/** The one line of context every field carries: what golfers see because of it. */
export const ContextLine = ({ field, isActive }: { field: FieldName; isActive?: boolean }) => {
    const help = FIELD_HELP[field];
    const Icon = help.staffOnly ? EyeOff : Eye;
    return (
        <p className={cx("flex items-start gap-1.5 text-xs transition duration-100 ease-linear", isActive ? "text-brand-secondary" : "text-tertiary")}>
            <Icon aria-hidden="true" className={cx("mt-px size-3.5 shrink-0", isActive ? "text-fg-brand-secondary" : "text-fg-quaternary")} />
            <span>{help.line}</span>
        </p>
    );
};

/**
 * Wraps a form field. Focusing anything inside it tells the golfer preview which spot to light up,
 * and its line of context turns brand-colored. Focus moving into a popover (a select list) keeps the
 * field active; clicking empty space clears it.
 */
export const Field = ({
    field,
    block,
    day,
    children,
    className,
    hideLine,
}: {
    field: FieldName;
    block?: number;
    day?: number;
    children: ReactNode;
    className?: string;
    /** For compact rows: the line shows only while the field is active. */
    hideLine?: boolean;
}) => {
    const { focus, setFocus } = useContext(FocusContext);
    const active = isFocused(focus, field, block, day);

    return (
        <div
            data-field={field}
            data-block={block}
            data-day={day}
            data-active={active || undefined}
            onFocusCapture={() => setFocus({ field, block, day })}
            onBlurCapture={() => {
                setTimeout(() => {
                    const el = document.activeElement;
                    if (!el || el === document.body) setFocus(null);
                }, 0);
            }}
            className={cx(
                "-mx-3 flex flex-col gap-2 rounded-xl px-3 py-2.5 transition duration-100 ease-linear",
                active ? "bg-brand-primary_alt ring-1 ring-brand ring-inset" : "ring-0",
                className,
            )}
        >
            {children}
            {(!hideLine || active) && <ContextLine field={field} isActive={active} />}
        </div>
    );
};
