"use client";

import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime } from "@/components/application/time-picker/time-picker";
import { Badge } from "@/components/base/badges/badges";
import { RadioButton, RadioGroup } from "@/components/base/radio-buttons/radio-buttons";
import { Field } from "./field";
import type { OnlineMode } from "./model";
import { blockLabel, onlineMode } from "./model";
import { BlockPicker, StepHeading } from "./ui";

const END_OF_DAY = 23 * 60 + 59;

export const modeLabel = (part: SchedulePart) => {
    const mode = onlineMode(part);
    if (mode === "staff") return "Staff only";
    if (mode === "all") return "Online all day";
    const opens = part.online !== null && part.online > 0 ? `opens ${formatTime(part.online)}` : null;
    const closes = part.onlineStop !== null && part.onlineStop < END_OF_DAY ? `closes ${formatTime(part.onlineStop)}` : null;
    return `Online, ${[opens, closes].filter(Boolean).join(", ")}`;
};

export const StepOnline = ({
    schedule,
    activeBlock,
    onActiveBlock,
    onChange,
}: {
    schedule: TeeSchedule;
    activeBlock: number;
    onActiveBlock: (i: number) => void;
    onChange: (next: Partial<TeeSchedule>) => void;
}) => {
    const i = Math.min(activeBlock, schedule.parts.length - 1);
    const part = schedule.parts[i];
    const set = (next: Partial<SchedulePart>) => onChange({ parts: schedule.parts.map((p, j) => (j === i ? { ...p, ...next } : p)) });
    const mode = onlineMode(part);

    const setMode = (next: OnlineMode) => {
        if (next === "staff") set({ restrictOnlineOnly: true });
        if (next === "all") set({ restrictOnlineOnly: false, online: null, onlineStop: END_OF_DAY });
        if (next === "window")
            set({ restrictOnlineOnly: false, online: part.online && part.online > 0 ? part.online : 7 * 60, onlineStop: part.onlineStop ?? END_OF_DAY });
    };

    return (
        <div className="flex flex-col gap-6">
            <StepHeading
                title="Online booking"
                description="Choose which blocks golfers can book in the Crane app and on the web, and when. Staff can always book every time in Buck."
            />

            <ul className="flex flex-col divide-y divide-secondary rounded-xl ring-1 ring-secondary" aria-label="Online booking by block">
                {schedule.parts.map((p, j) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                        <span className="font-medium text-primary">{blockLabel(p, j)}</span>
                        <Badge size="sm" type="pill-color" color={onlineMode(p) === "staff" ? "gray" : onlineMode(p) === "all" ? "success" : "warning"}>
                            {modeLabel(p)}
                        </Badge>
                    </li>
                ))}
            </ul>

            <BlockPicker schedule={schedule} value={i} onChange={onActiveBlock} />

            <Field field="onlineMode" block={i}>
                <RadioGroup aria-label={`Online booking for block ${i + 1}`} value={mode} onChange={(v) => setMode(v as OnlineMode)}>
                    <RadioButton value="all" label="Online all day" hint="Golfers can book these times in the app and on the web at any time." />
                    <RadioButton value="window" label="Set when online booking opens and closes" hint="For times that open later, like same-day twilight." />
                    <RadioButton value="staff" label="Staff only" hint="Golfers don't see these times. Staff book them by phone or at the counter." />
                </RadioGroup>
            </Field>

            {mode === "window" && (
                <div className="grid gap-x-4 sm:grid-cols-2">
                    <Field field="onlineFrom" block={i}>
                        <TimePicker
                            label="Online booking opens at"
                            showList={false}
                            placeholder="Type a time, like 7a"
                            value={part.online}
                            onChange={(online) => set({ online })}
                        />
                    </Field>
                    <Field field="onlineTo" block={i}>
                        <TimePicker
                            label="Online booking closes at"
                            showList={false}
                            placeholder="Type a time, like 11:59p"
                            value={part.onlineStop}
                            onChange={(onlineStop) => set({ onlineStop })}
                        />
                    </Field>
                </div>
            )}
        </div>
    );
};
