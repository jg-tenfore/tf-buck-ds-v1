"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle, ChevronDown, EyeOff, Plus, Trash01 } from "@untitledui/icons";
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { clockToGap, gapToClock } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { InputNumber } from "@/components/base/input/input-number";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import type { StepId } from "./model";
import { backChoices, blockLabel, frontChoices, listLabel } from "./model";
import type { WizardState } from "./state";
import { checks } from "./state";
import { modeLabel } from "./step-online";
import { StepHeading } from "./ui";
import { blockLine, blockTimesOf, dayCount, dayParts, daysLabel, groupByHours, slotCount, toSchedules } from "./week";

const whoLine = (part: SchedulePart) => {
    const front = frontChoices(part);
    const back = backChoices(part);
    const bits = [
        front.length === 2 ? "9 or 18 holes" : `${front[0]} holes`,
        back.length ? "also starts on hole 10" : null,
        part.minPlayers > 1 ? `at least ${part.minPlayers} players` : "1 to 4 players",
        part.filters.memberships.length ? `members only (${listLabel(part.filters.memberships)})` : null,
        part.filters.customerTypes.length ? `${listLabel(part.filters.customerTypes)} only` : null,
        part.filters.transportTypes.length ? listLabel(part.filters.transportTypes) : "any cart or walking",
        modeLabel(part),
    ];
    return bits.filter(Boolean).join(" · ");
};

/** Settings golfers never see. Collapsed until staff need them. */
const Advanced = ({ schedule, onChange }: { schedule: TeeSchedule; onChange: (next: Partial<TeeSchedule>) => void }) => {
    const [open, setOpen] = useState(false);
    const setPart = (i: number, next: Partial<SchedulePart>) => onChange({ parts: schedule.parts.map((p, j) => (j === i ? { ...p, ...next } : p)) });

    return (
        <section className="rounded-xl ring-1 ring-secondary">
            <button
                type="button"
                aria-expanded={open}
                aria-controls="advanced-settings"
                onClick={() => setOpen(!open)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-left outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2"
            >
                <EyeOff aria-hidden="true" className="size-5 shrink-0 text-fg-quaternary" />
                <span className="flex flex-1 flex-col">
                    <span className="text-sm font-semibold text-primary">Advanced</span>
                    <span className="text-sm text-tertiary">Staff-only settings: golfers won't see these.</span>
                </span>
                <ChevronDown aria-hidden="true" className={cx("size-5 text-fg-quaternary transition duration-100 ease-linear", open && "rotate-180")} />
            </button>

            {open && (
                <div id="advanced-settings" className="flex flex-col gap-6 border-t border-secondary p-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <InputNumber
                            label="9-hole block count"
                            hint="Tee times held for 9-hole play."
                            minValue={0}
                            value={schedule.nineHoleBlockCount}
                            onChange={(n) => Number.isFinite(n) && onChange({ nineHoleBlockCount: n })}
                        />
                        <InputNumber
                            label="Minutes after sunrise"
                            hint="For a block that starts at sunrise."
                            minValue={0}
                            value={clockToGap(schedule.sunrise.timeAfterSunrise)}
                            onChange={(n) => Number.isFinite(n) && onChange({ sunrise: { ...schedule.sunrise, timeAfterSunrise: gapToClock(n) } })}
                        />
                        <InputNumber
                            label="Minutes before sunset"
                            hint="For a block that stops at sunset."
                            minValue={0}
                            value={clockToGap(schedule.sunrise.timeBeforeSunset)}
                            onChange={(n) => Number.isFinite(n) && onChange({ sunrise: { ...schedule.sunrise, timeBeforeSunset: gapToClock(n) } })}
                        />
                    </div>

                    <div className="flex flex-col gap-3">
                        <Toggle
                            label="Legacy split tees"
                            hint="Old split-tee setup. Use a second block instead when you can."
                            isSelected={schedule.legacy.splitTee}
                            onChange={(splitTee) => onChange({ legacy: { ...schedule.legacy, splitTee } })}
                        />
                        {schedule.legacy.splitTee && (
                            <InputNumber
                                label="Split count"
                                className="max-w-40"
                                minValue={0}
                                value={schedule.legacy.splitCount}
                                onChange={(n) => Number.isFinite(n) && onChange({ legacy: { ...schedule.legacy, splitCount: n } })}
                            />
                        )}
                    </div>

                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-0.5">
                            <p className="text-sm font-semibold text-primary">Sales quotas</p>
                            <p className="text-sm text-tertiary">Caps on how many of a block's spots each sales channel can sell.</p>
                        </div>
                        {schedule.parts.map((part, i) => (
                            <div key={part.id} className="flex flex-col gap-2 rounded-lg bg-secondary p-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-secondary">{blockLabel(part, i)}</span>
                                    <Button
                                        size="sm"
                                        color="link-color"
                                        iconLeading={Plus}
                                        onClick={() => setPart(i, { salesQuotas: [...part.salesQuotas, { label: "", amount: 0 }] })}
                                    >
                                        Add quota
                                    </Button>
                                </div>
                                {part.salesQuotas.length === 0 && <p className="text-sm text-tertiary">No quotas.</p>}
                                {part.salesQuotas.map((q, k) => (
                                    <div key={k} className="flex items-end gap-2">
                                        <Input
                                            aria-label="Quota name"
                                            size="sm"
                                            placeholder="Online"
                                            className="flex-1"
                                            value={q.label}
                                            onChange={(label) => setPart(i, { salesQuotas: part.salesQuotas.map((x, m) => (m === k ? { ...x, label } : x)) })}
                                        />
                                        <InputNumber
                                            aria-label="Quota amount"
                                            size="sm"
                                            className="w-28"
                                            minValue={0}
                                            value={q.amount}
                                            onChange={(amount) =>
                                                Number.isFinite(amount) &&
                                                setPart(i, { salesQuotas: part.salesQuotas.map((x, m) => (m === k ? { ...x, amount } : x)) })
                                            }
                                        />
                                        <Button
                                            size="sm"
                                            color="tertiary"
                                            iconLeading={Trash01}
                                            aria-label="Remove quota"
                                            onClick={() => setPart(i, { salesQuotas: part.salesQuotas.filter((_, m) => m !== k) })}
                                        />
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
};

const STATUS_TEXT: Record<WizardState["status"], string> = {
    open: "Open with set tee times",
    "no-times": "Open, no tee times (walk-ups only)",
    "temp-closed": "Temporarily closed",
    "season-closed": "Closed for the season",
};

export const StepReview = ({
    state,
    onChange,
    onGoTo,
}: {
    state: WizardState;
    onChange: (next: Partial<TeeSchedule>) => void;
    onGoTo: (step: StepId) => void;
}) => {
    const schedule = state.schedule;
    const found = checks(state);
    const courses = schedule.subCourses.length ? listLabel(schedule.subCourses) : "no course yet";
    const groups = groupByHours(state.week);
    const saved = toSchedules(schedule, state.week);
    const closedDays = state.week.map((d, i) => (d.closed ? i : -1)).filter((i) => i >= 0);
    const weekly = state.week.reduce((n, d) => n + dayCount(d), 0);
    const slots = slotCount(state.week);
    const isOpen = state.status === "open";
    const openLabel = daysLabel(groups.flatMap((g) => g.days));

    return (
        <div className="flex flex-col gap-6">
            <StepHeading title="Review" description="Read it back in plain words, check the warnings, then create the schedule." />

            <section className="flex flex-col gap-3" aria-label="Summary">
                <p data-summary className="text-md text-secondary">
                    <span className="font-semibold text-primary">{schedule.description || "This schedule"}</span> runs
                    {schedule.startDate && (
                        <>
                            {" "}
                            from <span className="font-semibold text-primary">{schedule.startDate}</span> to{" "}
                            <span className="font-semibold text-primary">{schedule.endDate || "no end date"}</span>
                        </>
                    )}{" "}
                    on <span className="font-semibold text-primary">{courses}</span>. Status:{" "}
                    <span className="font-semibold text-primary">{STATUS_TEXT[state.status]}</span>
                    {isOpen ? (
                        <>
                            , open <span className="font-semibold text-primary">{openLabel === "Every day" ? "every day" : openLabel}</span> with{" "}
                            <span className="font-semibold text-primary">{weekly} tee times a week</span>.
                        </>
                    ) : state.status === "no-times" ? (
                        <>. Golfers see "No online tee times: walk-ups welcome."</>
                    ) : (
                        <>
                            , reopening <span className="font-semibold text-primary">{state.closure.reopen || "on a date to be set"}</span>
                            {state.closure.reason.trim() ? ` (${state.closure.reason.trim()})` : ""}.
                        </>
                    )}
                </p>
                {schedule.publicNotes.trim() ? (
                    <p className="text-sm text-tertiary">Golfers see this note above the tee times: "{schedule.publicNotes.trim()}"</p>
                ) : (
                    <p className="text-sm text-tertiary">No note for golfers.</p>
                )}
            </section>

            <section className="flex flex-col gap-2" aria-label="Problems to check">
                {found.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-lg bg-success-primary px-3 py-2.5 text-sm text-success-primary">
                        <CheckCircle aria-hidden="true" className="size-4 shrink-0 text-fg-success-primary" />
                        No problems found.
                    </div>
                ) : (
                    found.map((c) => {
                        const Icon = c.tone === "error" ? AlertCircle : AlertTriangle;
                        return (
                            <div
                                key={c.id}
                                data-check={c.id}
                                className={cx(
                                    "flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm",
                                    c.tone === "error" ? "bg-error-primary text-error-primary" : "bg-warning-primary text-warning-primary",
                                )}
                            >
                                <Icon
                                    aria-hidden="true"
                                    className={cx("mt-0.5 size-4 shrink-0", c.tone === "error" ? "text-fg-error-primary" : "text-fg-warning-primary")}
                                />
                                <span className="flex-1">
                                    <span className="font-semibold">{c.title}.</span> {c.detail}
                                </span>
                                <Button size="sm" color="link-gray" onClick={() => onGoTo(c.step)}>
                                    Fix
                                </Button>
                            </div>
                        );
                    })
                )}
            </section>

            <section data-how-it-saves className="flex flex-col gap-2 rounded-xl bg-secondary p-4" aria-label="How it saves">
                <p className="text-sm font-semibold text-primary">How it saves</p>
                {isOpen ? (
                    <>
                        <p className="text-sm text-tertiary">
                            Days with the same hours share one tee schedule, and each block becomes a part of it. This saves as{" "}
                            <span className="font-semibold text-secondary">
                                {saved.length} tee {saved.length === 1 ? "schedule" : "schedules"}
                            </span>
                            :
                        </p>
                        <ul className="flex flex-col gap-1 text-sm text-secondary">
                            {saved.map((sc, n) => (
                                <li key={sc.id}>
                                    <span className="font-semibold text-primary">
                                        {schedule.description || "Schedule"} ({daysLabel(groups[n].days)})
                                    </span>
                                    : {sc.parts.length} {sc.parts.length === 1 ? "part" : "parts"}, on {listLabel(sc.weekdays)}
                                </li>
                            ))}
                        </ul>
                        {closedDays.length > 0 && <p className="text-sm text-tertiary">{daysLabel(closedDays)}: closed, so no schedule.</p>}
                        {slots > 1 && (
                            <p className="text-sm text-tertiary">Each block's holes, players and online settings apply to that block on every day.</p>
                        )}
                    </>
                ) : (
                    <p className="text-sm text-tertiary">
                        Saves one tee schedule marked "{STATUS_TEXT[state.status]}". The daily tee sheet makes no tee times
                        {state.status === "no-times" ? ", and golfers see the walk-up note." : " until it reopens."}
                    </p>
                )}
            </section>

            {isOpen &&
                groups.map((g, n) => (
                    <section key={n} className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-secondary" aria-label={`Tee times ${daysLabel(g.days)}`}>
                        <p className="text-sm font-semibold text-primary">{daysLabel(g.days)}</p>
                        {dayParts(schedule, { closed: false, blocks: g.blocks }).map((part, k) => {
                            const times = blockTimesOf(part);
                            return (
                                <div key={k} className="flex flex-col gap-1.5">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="text-sm font-medium text-secondary">{blockLabel(part, k)}</p>
                                        <p className="text-sm text-tertiary">{blockLine(part)}</p>
                                    </div>
                                    <p className="text-xs text-tertiary">{whoLine(part)}</p>
                                    <ul className="flex flex-wrap gap-1.5" aria-label={`${daysLabel(g.days)} block ${k + 1} tee times`}>
                                        {times.map((m) => (
                                            <li key={m} className="rounded-md bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary tabular-nums">
                                                {formatTime(m)}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        })}
                    </section>
                ))}

            <Advanced schedule={{ ...schedule, parts: schedule.parts.slice(0, slots) }} onChange={onChange} />
        </div>
    );
};
