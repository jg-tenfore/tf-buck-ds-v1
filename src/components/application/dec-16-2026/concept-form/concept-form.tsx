"use client";

/**
 * Concept A · "The same form, cleaned up" (Dec 16, 2026).
 *
 * The smallest change engineering could ship soon. Same page, same two columns, same fields and
 * the same `TeeSchedule` model underneath. What changes:
 * - times are typed only (TimePicker `showList={false}`), so 6:51 AM is as easy as 6:00 AM;
 * - the gap reads "10 min" instead of "00:10:00";
 * - "Stop" becomes "Last tee time", picked from the times the gap makes (stored as `stop`, which
 *   today's rule treats as "at or before"), with sunset and "after N tee times" as choices;
 * - every part shows the tee times it makes, live, and flags a time repeated between two parts;
 * - plain labels, one line of help, and rarely used settings fold under "More settings".
 */
import { useState } from "react";
import { Plus, Trash01 } from "@untitledui/icons";
import { AppShell } from "@/components/application/app-navigation/app-shell";
import { SUB_COURSES, type SchedulePart, type TeeSchedule, WEEKDAYS, clockToGap, gapToClock } from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime } from "@/components/application/time-picker/time-picker";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { InputNumber } from "@/components/base/input/input-number";
import { Label } from "@/components/base/input/label";
import { TextArea } from "@/components/base/textarea/textarea";
import { Toggle } from "@/components/base/toggle/toggle";
import { PartCard, PartJoin, partTimes } from "./part-card";
import { ChipToggles, GapField, MoreSettings, TeeSchedulesHeader, plural } from "./shared";

const MAIN_COURSE = "Main course";
const WEEKDAY_SET = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const WEEKEND_SET = ["Saturday", "Sunday"];

const Card = ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) => (
    <section className="flex flex-col gap-5 rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary">
        <div>
            <h2 className="text-lg font-semibold text-primary">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-tertiary">{description}</p>}
        </div>
        {children}
    </section>
);

const newPart = (n: number, start: number): SchedulePart => ({
    id: `part-${Date.now()}-${n}`,
    description: "",
    color: "",
    start,
    atSunrise: false,
    online: null,
    gap: 10,
    stop: start + 120,
    atSunset: false,
    atTeeTimeNumber: null,
    onlineStop: null,
    autoBlocks: { minutesBeforeSunset: null, teeTimesBeforeSunset: null, disableReserve: false },
    holes: { frontMin: null, frontMax: null, backMin: null, backMax: null },
    restrictOnlineOnly: false,
    minPlayers: 1,
    shotgunGroups: null,
    filters: { memberships: [], customerTypes: [], transportTypes: [] },
    salesQuotas: [],
});

export const ConceptFormScreen = ({ initial, isNew = false }: { initial: TeeSchedule; isNew?: boolean }) => {
    const [schedule, setSchedule] = useState<TeeSchedule>(initial);
    const set = (patch: Partial<TeeSchedule>) => setSchedule((s) => ({ ...s, ...patch }));
    const setPart = (i: number, part: SchedulePart) => setSchedule((s) => ({ ...s, parts: s.parts.map((p, j) => (j === i ? part : p)) }));

    const allTimes = schedule.parts.flatMap(partTimes);
    const first = allTimes.length ? Math.min(...allTimes) : null;
    const last = allTimes.length ? Math.max(...allTimes) : null;

    const courses = [...(schedule.forMainCourse ? [MAIN_COURSE] : []), ...schedule.subCourses];

    const addPart = () => {
        const prev = schedule.parts[schedule.parts.length - 1];
        const prevTimes = prev ? partTimes(prev) : [];
        const start = prevTimes.length ? prevTimes[prevTimes.length - 1] + prev.gap : 7 * 60;
        set({ parts: [...schedule.parts, { ...newPart(schedule.parts.length + 1, start), gap: prev?.gap ?? 10 }] });
    };

    return (
        <AppShell activeUrl="/golf/tee-sheet/schedules">
            <div className="flex min-h-screen flex-col">
                <TeeSchedulesHeader
                    tabLabel={isNew ? "New schedule" : schedule.description || "New schedule"}
                    badge={
                        <Badge size="sm" type="pill-color" color="brand">
                            Concept A
                        </Badge>
                    }
                />

                <div className="grid flex-1 grid-cols-1 items-start gap-6 p-6 lg:p-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                    {/* -------------------------------- Left: the schedule -------------------------------- */}
                    <div className="flex flex-col gap-6">
                        <Card title="Schedule" description="When this schedule is used.">
                            <Input
                                label="Name"
                                hint="Only staff see this name."
                                placeholder="e.g. Winter weekdays"
                                value={schedule.description}
                                onChange={(description) => set({ description })}
                            />
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Input
                                    label="First day"
                                    placeholder="e.g. Dec 10, 2026"
                                    value={schedule.startDate}
                                    onChange={(startDate) => set({ startDate })}
                                />
                                <Input
                                    label="Last day"
                                    placeholder="Leave blank to keep going"
                                    value={schedule.endDate}
                                    onChange={(endDate) => set({ endDate })}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between gap-3">
                                    <Label>Days of the week</Label>
                                    <div className="flex gap-3">
                                        <Button size="sm" color="link-color" onClick={() => set({ weekdays: [...WEEKDAYS] })}>
                                            Every day
                                        </Button>
                                        <Button size="sm" color="link-color" onClick={() => set({ weekdays: [...WEEKDAY_SET] })}>
                                            Weekdays
                                        </Button>
                                        <Button size="sm" color="link-color" onClick={() => set({ weekdays: [...WEEKEND_SET] })}>
                                            Weekends
                                        </Button>
                                    </div>
                                </div>
                                <ChipToggles
                                    aria-label="Days of the week"
                                    options={WEEKDAYS}
                                    selected={schedule.weekdays}
                                    onChange={(weekdays) => set({ weekdays: WEEKDAYS.filter((d) => weekdays.includes(d)) })}
                                    renderLabel={(d) => d.slice(0, 3)}
                                />
                                <p className="text-sm text-tertiary">The schedule runs on these days, between the first and last day.</p>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <Label>Courses</Label>
                                <ChipToggles
                                    aria-label="Courses"
                                    options={[MAIN_COURSE, ...SUB_COURSES]}
                                    selected={courses}
                                    onChange={(next) =>
                                        set({ forMainCourse: next.includes(MAIN_COURSE), subCourses: SUB_COURSES.filter((c) => next.includes(c)) })
                                    }
                                />
                            </div>

                            <div className="flex flex-col gap-4">
                                <Toggle
                                    label="Default schedule"
                                    hint="Used on any day that no other schedule covers."
                                    isSelected={schedule.isDefault}
                                    onChange={(isDefault) => set({ isDefault })}
                                />
                                <Toggle
                                    label="Wins over other schedules"
                                    hint="If another schedule covers the same day, use this one."
                                    isSelected={schedule.overrideAll}
                                    onChange={(overrideAll) => set({ overrideAll })}
                                />
                            </div>

                            <div className="flex flex-col gap-2">
                                <div>
                                    <Label>Extra dates</Label>
                                    <p className="mt-0.5 text-sm text-tertiary">Also use this schedule on these dates, like a holiday Monday.</p>
                                </div>
                                {schedule.additionalDates.map((d, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <Input
                                            size="sm"
                                            aria-label="From"
                                            placeholder="From"
                                            value={d.start}
                                            onChange={(start) =>
                                                set({ additionalDates: schedule.additionalDates.map((x, j) => (j === i ? { ...x, start } : x)) })
                                            }
                                        />
                                        <span className="text-sm text-tertiary">to</span>
                                        <Input
                                            size="sm"
                                            aria-label="To"
                                            placeholder="To (optional)"
                                            value={d.end}
                                            onChange={(end) => set({ additionalDates: schedule.additionalDates.map((x, j) => (j === i ? { ...x, end } : x)) })}
                                        />
                                        <ButtonUtility
                                            icon={Trash01}
                                            size="xs"
                                            color="tertiary"
                                            tooltip="Remove date"
                                            onClick={() => set({ additionalDates: schedule.additionalDates.filter((_, j) => j !== i) })}
                                        />
                                    </div>
                                ))}
                                <div>
                                    <Button
                                        size="sm"
                                        color="link-color"
                                        onClick={() => set({ additionalDates: [...schedule.additionalDates, { start: "", end: "" }] })}
                                    >
                                        + Add a date
                                    </Button>
                                </div>
                            </div>

                            <TextArea
                                label="Note for golfers"
                                hint="Golfers see this when they book."
                                placeholder="e.g. Cart path only today."
                                rows={3}
                                value={schedule.publicNotes}
                                onChange={(publicNotes) => set({ publicNotes })}
                            />

                            <MoreSettings summary="Sunrise and sunset, 9-hole blocks, old split-tee settings">
                                <SunriseSettings schedule={schedule} set={set} />
                                <InputNumber
                                    label="9-hole blocks"
                                    hint="How many 9-hole blocks the tee sheet holds."
                                    value={schedule.nineHoleBlockCount}
                                    minValue={0}
                                    onChange={(n) => !Number.isNaN(n) && set({ nineHoleBlockCount: n })}
                                    formatOptions={{ maximumFractionDigits: 0 }}
                                    className="sm:w-1/2"
                                />
                                <LegacySettings schedule={schedule} set={set} />
                            </MoreSettings>
                        </Card>
                    </div>

                    {/* -------------------------------- Right: the parts -------------------------------- */}
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-primary">Tee times</h2>
                                <p className="mt-0.5 text-sm text-tertiary">Each part is a run of tee times, like mornings or twilight.</p>
                                <p className="mt-1 text-sm font-semibold text-secondary tabular-nums" data-testid="schedule-total">
                                    {first !== null && last !== null
                                        ? `${formatTime(first)} – ${formatTime(last)} · ${plural(allTimes.length, "tee time")} a day`
                                        : "No tee times yet"}
                                </p>
                            </div>
                            <Button size="sm" color="secondary" iconLeading={Plus} onClick={addPart}>
                                Add part
                            </Button>
                        </div>

                        {schedule.parts.map((part, i) => (
                            <div key={part.id} className="flex flex-col gap-4">
                                {i > 0 && (
                                    <PartJoin
                                        prev={schedule.parts[i - 1]}
                                        next={part}
                                        prevIndex={i - 1}
                                        onFixPrev={(stop) => setPart(i - 1, { ...schedule.parts[i - 1], stop, atSunset: false, atTeeTimeNumber: null })}
                                        onFixNext={(start) => setPart(i, { ...part, start })}
                                    />
                                )}
                                <PartCard
                                    part={part}
                                    index={i}
                                    onChange={(next) => setPart(i, next)}
                                    onRemove={i > 0 ? () => set({ parts: schedule.parts.filter((_, j) => j !== i) }) : undefined}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Save bar */}
                <div className="sticky bottom-0 z-10 flex items-center justify-between gap-4 border-t border-secondary bg-primary px-6 py-3 lg:px-8">
                    <p className="text-sm text-tertiary">
                        {schedule.weekdays.length ? schedule.weekdays.map((d) => d.slice(0, 3)).join(", ") : "No days picked"} ·{" "}
                        {plural(schedule.parts.length, "part")} · {plural(allTimes.length, "tee time")} a day
                    </p>
                    <div className="flex gap-3">
                        <Button size="md" color="secondary">
                            Cancel
                        </Button>
                        <Button size="md">Save schedule</Button>
                    </div>
                </div>
            </div>
        </AppShell>
    );
};

/* ------------------------------------------------------------------ */
/*  Folded settings                                                    */
/* ------------------------------------------------------------------ */

type SetSchedule = (patch: Partial<TeeSchedule>) => void;

const SunriseSettings = ({ schedule, set }: { schedule: TeeSchedule; set: SetSchedule }) => {
    const s = schedule.sunrise;
    return (
        <div className="flex flex-col gap-3">
            <div>
                <Label>Sunrise and sunset</Label>
                <p className="mt-0.5 text-sm text-tertiary">Only used by parts set to start at sunrise or stop at sunset.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                    <GapField
                        label="Minutes from sunrise"
                        minValue={0}
                        value={clockToGap(s.timeAfterSunrise)}
                        onChange={(m) => set({ sunrise: { ...s, timeAfterSunrise: gapToClock(m) } })}
                    />
                    <Toggle
                        size="sm"
                        label="Before sunrise, not after"
                        isSelected={s.isBeforeSunrise}
                        onChange={(isBeforeSunrise) => set({ sunrise: { ...s, isBeforeSunrise } })}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <GapField
                        label="Minutes from sunset"
                        minValue={0}
                        value={clockToGap(s.timeBeforeSunset)}
                        onChange={(m) => set({ sunrise: { ...s, timeBeforeSunset: gapToClock(m) } })}
                    />
                    <Toggle
                        size="sm"
                        label="After sunset, not before"
                        isSelected={s.isAfterSunset}
                        onChange={(isAfterSunset) => set({ sunrise: { ...s, isAfterSunset } })}
                    />
                </div>
            </div>
        </div>
    );
};

const LegacySettings = ({ schedule, set }: { schedule: TeeSchedule; set: SetSchedule }) => {
    const l = schedule.legacy;
    const setL = (patch: Partial<TeeSchedule["legacy"]>) => set({ legacy: { ...l, ...patch } });
    const num = (n: number | null) => n ?? Number.NaN;
    return (
        <div className="flex flex-col gap-3">
            <div>
                <Label>Split tee (old settings)</Label>
                <p className="mt-0.5 text-sm text-tertiary">The older way to split the tee. For new schedules, add a part instead.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Toggle label="Split tee" isSelected={l.splitTee} onChange={(splitTee) => setL({ splitTee })} />
                <InputNumber label="Split count" value={l.splitCount} minValue={0} onChange={(n) => !Number.isNaN(n) && setL({ splitCount: n })} />
                <Toggle label="Second split" isSelected={l.splitTee2} onChange={(splitTee2) => setL({ splitTee2 })} />
                <InputNumber
                    label="Second split count"
                    value={num(l.splitCount2)}
                    minValue={0}
                    onChange={(n) => setL({ splitCount2: Number.isNaN(n) ? null : n })}
                />
                <TimePicker
                    showList={false}
                    label="Second split starts"
                    placeholder="e.g. 1:00 PM"
                    value={l.hardStart2}
                    onChange={(hardStart2) => setL({ hardStart2 })}
                />
                <TimePicker
                    showList={false}
                    label="Second split ends"
                    placeholder="e.g. 4:00 PM"
                    value={l.hardStop2}
                    onChange={(hardStop2) => setL({ hardStop2 })}
                />
                <GapField label="Second split gap" minValue={0} value={clockToGap(l.gap2)} onChange={(m) => setL({ gap2: gapToClock(m) })} />
                <InputNumber
                    label="Second split shotgun groups"
                    value={num(l.shotgunGroups2)}
                    minValue={0}
                    onChange={(n) => setL({ shotgunGroups2: Number.isNaN(n) ? null : n })}
                />
            </div>
        </div>
    );
};
