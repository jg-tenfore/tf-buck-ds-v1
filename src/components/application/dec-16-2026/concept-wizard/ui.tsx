"use client";

import type { ReactNode } from "react";
import type { TeeSchedule } from "@/components/application/tee-schedules/data";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { cx } from "@/utils/cx";
import { blockLabel } from "./model";

/** The heading every step starts with. */
export const StepHeading = ({ title, description, action }: { title: string; description: string; action?: ReactNode }) => (
    <div className="flex flex-col gap-3 border-b border-secondary pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-primary">{title}</h2>
            <p className="max-w-xl text-sm text-tertiary">{description}</p>
        </div>
        {action}
    </div>
);

/** A titled group of fields inside a step. */
export const Group = ({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) => (
    <section className={cx("flex flex-col gap-1", className)}>
        <div className="flex flex-col gap-0.5 pb-1">
            <h3 className="text-sm font-semibold text-primary">{title}</h3>
            {description && <p className="text-sm text-tertiary">{description}</p>}
        </div>
        {children}
    </section>
);

/** The label above a control that isn't a labelled input (chip groups, lists). */
export const ControlLabel = ({ children, id }: { children: ReactNode; id?: string }) => (
    <span id={id} className="text-sm font-medium text-secondary">
        {children}
    </span>
);

/** Picks which block the Who can book and Online booking steps are editing. */
export const BlockPicker = ({ schedule, value, onChange }: { schedule: TeeSchedule; value: number; onChange: (i: number) => void }) =>
    schedule.parts.length > 1 ? (
        <div className="flex flex-col gap-1.5">
            <ControlLabel id="block-picker-label">Editing</ControlLabel>
            <ButtonGroup
                size="sm"
                aria-labelledby="block-picker-label"
                selectedKeys={new Set([String(value)])}
                disallowEmptySelection
                onSelectionChange={(keys) => {
                    const k = [...keys][0];
                    if (k !== undefined) onChange(Number(k));
                }}
            >
                {schedule.parts.map((p, i) => (
                    <ButtonGroupItem key={p.id} id={String(i)}>
                        {blockLabel(p, i)}
                    </ButtonGroupItem>
                ))}
            </ButtonGroup>
        </div>
    ) : null;
