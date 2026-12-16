"use client";

/**
 * Concept B · "Like setting business hours" (Dec 16, 2026).
 *
 * One simple screen: name, courses, dates, then a weekly hours editor with a row per weekday.
 * Each row is open or closed and holds blocks of hours (first tee time, last tee time, every N
 * min). "+ Add hours" adds a block for a split day or twilight. Each block's rules sit behind a
 * small "Rules" link, written out as a short sentence. Special dates work like holiday hours.
 *
 * Under the hood it's still today's model: a block is a part and the days are the schedule's
 * weekdays. A week where days differ saves as several schedules. See `model.ts` (`toSchedules`).
 */
import { useState } from "react";
import { AlertTriangle, CalendarDate, ChevronDown, Copy01, Plus } from "@untitledui/icons";
import { AppShell } from "@/components/application/app-navigation/app-shell";
import { SUB_COURSES, type SchedulePart, type TeeSchedule } from "@/components/application/tee-schedules/data";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Dropdown } from "@/components/base/dropdown/dropdown";
import { Input } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import { TextArea } from "@/components/base/textarea/textarea";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import { ChipToggles, MoreSettings, TeeSchedulesHeader, plural } from "../concept-form/shared";
import { BlockRow } from "./block-row";
import {
    DAY_ORDER,
    type DayHours,
    type HoursDraft,
    WEEKDAY_NAMES,
    WEEKEND_NAMES,
    blockTimes,
    cloneBlock,
    countIssues,
    dayRangeLabel,
    dayTimes,
    fixBlocks,
    groupDays,
    hoursLine,
    nextBlock,
    savesAsSentence,
    toSchedules,
} from "./model";
import { SpecialDates, specialLine } from "./special-dates";

const MAIN_COURSE = "Main course";

const Card = ({
    title,
    description,
    action,
    children,
    className,
}: {
    title: string;
    description?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) => (
    <section className={cx("flex flex-col gap-5 rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary", className)}>
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
                <h2 className="text-lg font-semibold text-primary">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-tertiary">{description}</p>}
            </div>
            {action}
        </div>
        {children}
    </section>
);

export const ConceptHoursScreen = ({
    initial,
    base,
    isNew = false,
    initialRulesOpen = null,
}: {
    initial: HoursDraft;
    /** The schedule this draft came from (ids and the rarely used settings carry over on save). */
    base: TeeSchedule;
    isNew?: boolean;
    /** Block id whose rules start open. */
    initialRulesOpen?: string | null;
}) => {
    const [draft, setDraft] = useState<HoursDraft>(initial);
    const [rulesOpen, setRulesOpen] = useState<string | null>(initialRulesOpen);
    const set = (patch: Partial<HoursDraft>) => setDraft((d) => ({ ...d, ...patch }));
    const setDay = (day: string, patch: Partial<DayHours>) => setDraft((d) => ({ ...d, days: d.days.map((x) => (x.day === day ? { ...x, ...patch } : x)) }));

    const copyTo = (from: DayHours, targets: string[]) =>
        setDraft((d) => ({
            ...d,
            days: d.days.map((x) => (targets.includes(x.day) && x.day !== from.day ? { ...x, open: true, blocks: from.blocks.map(cloneBlock) } : x)),
        }));

    const rulesEverywhere = (b: SchedulePart, index: number) =>
        setDraft((d) => ({
            ...d,
            days: d.days.map((x) => ({
                ...x,
                blocks: x.blocks.map((y, i) =>
                    i === index
                        ? {
                              ...y,
                              description: b.description,
                              color: b.color,
                              filters: { ...b.filters },
                              holes: { ...b.holes },
                              minPlayers: b.minPlayers,
                              online: b.online,
                              onlineStop: b.onlineStop,
                          }
                        : y,
                ),
            })),
        }));

    const courses = [...(draft.forMainCourse ? [MAIN_COURSE] : []), ...draft.subCourses];
    const template = base.parts[0];

    return (
        <AppShell activeUrl="/golf/tee-sheet/schedules">
            <div className="flex min-h-screen flex-col">
                <TeeSchedulesHeader
                    tabLabel={isNew ? "New schedule" : draft.name || "New schedule"}
                    badge={
                        <Badge size="sm" type="pill-color" color="brand">
                            Concept B
                        </Badge>
                    }
                />

                <div className="grid flex-1 grid-cols-1 items-start gap-6 p-6 lg:p-8 xl:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="flex min-w-0 flex-col gap-6">
                        {/* -------------------------------- About -------------------------------- */}
                        <Card title="Schedule" description="A name, the courses it's for, and when it runs.">
                            <Input
                                label="Name"
                                hint="Only staff see this name."
                                placeholder="e.g. Winter hours"
                                value={draft.name}
                                onChange={(name) => set({ name })}
                            />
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
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Input
                                    label="First day"
                                    icon={CalendarDate}
                                    placeholder="e.g. Mar 1, 2027"
                                    value={draft.startDate}
                                    onChange={(startDate) => set({ startDate })}
                                />
                                <Input
                                    label="Last day"
                                    icon={CalendarDate}
                                    placeholder="Leave blank to keep going"
                                    value={draft.endDate}
                                    onChange={(endDate) => set({ endDate })}
                                />
                            </div>
                            <MoreSettings summary="Default schedule, note for golfers">
                                <Toggle
                                    label="Default schedule"
                                    hint="Used on any day that no other schedule covers."
                                    isSelected={draft.isDefault}
                                    onChange={(isDefault) => set({ isDefault })}
                                />
                                <TextArea
                                    label="Note for golfers"
                                    hint="Golfers see this when they book."
                                    rows={2}
                                    value={draft.publicNotes}
                                    onChange={(publicNotes) => set({ publicNotes })}
                                />
                            </MoreSettings>
                        </Card>

                        {/* -------------------------------- Weekly hours -------------------------------- */}
                        <Card title="Tee time hours" description="Your first and last tee time each day. Add hours for a split day or twilight.">
                            <div className="-mx-5 border-t border-secondary">
                                {draft.days.map((d) => (
                                    <DayRow
                                        key={d.day}
                                        day={d}
                                        rulesOpen={rulesOpen}
                                        setRulesOpen={setRulesOpen}
                                        onChange={(patch) => setDay(d.day, patch)}
                                        onCopy={(targets) => copyTo(d, targets)}
                                        onRulesEverywhere={rulesEverywhere}
                                        template={template}
                                    />
                                ))}
                            </div>
                        </Card>

                        {/* -------------------------------- Special dates -------------------------------- */}
                        <SpecialDates draft={draft} set={set} template={template} />
                    </div>

                    <SummaryPanel
                        draft={draft}
                        base={base}
                        onFixAll={() => setDraft((d) => ({ ...d, days: d.days.map((x) => (x.open ? { ...x, blocks: fixBlocks(x.blocks) } : x)) }))}
                    />
                </div>

                <div className="sticky bottom-0 z-10 flex items-center justify-between gap-4 border-t border-secondary bg-primary px-6 py-3 lg:px-8">
                    <p className="text-sm text-tertiary">{savesAsSentence(toSchedules(draft, base))}</p>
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
/*  One weekday                                                        */
/* ------------------------------------------------------------------ */

const DayRow = ({
    day,
    rulesOpen,
    setRulesOpen,
    onChange,
    onCopy,
    onRulesEverywhere,
    template,
}: {
    day: DayHours;
    rulesOpen: string | null;
    setRulesOpen: (id: string | null) => void;
    onChange: (patch: Partial<DayHours>) => void;
    onCopy: (targets: string[]) => void;
    onRulesEverywhere: (b: SchedulePart, index: number) => void;
    template: SchedulePart;
}) => {
    const setBlock = (i: number, b: SchedulePart) => onChange({ blocks: day.blocks.map((x, j) => (j === i ? b : x)) });
    const count = dayTimes(day.blocks).length;

    return (
        <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-4 border-b border-secondary px-5 py-4 last:border-b-0" data-testid={`day-${day.day}`}>
            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3 pt-1.5">
                    <Toggle
                        aria-label={`${day.day} open`}
                        isSelected={day.open}
                        onChange={(open) => onChange({ open, blocks: open && day.blocks.length === 0 ? [nextBlock([], template)] : day.blocks })}
                    />
                    <span className={cx("text-sm font-semibold", day.open ? "text-primary" : "text-tertiary")}>{day.day}</span>
                </div>
                {day.open && (
                    <span className="pl-12 text-xs text-tertiary tabular-nums" data-testid="day-count">
                        {plural(count, "tee time")}
                    </span>
                )}
            </div>

            {day.open ? (
                <div className="flex min-w-0 flex-col gap-4">
                    {day.blocks.map((b, i) => (
                        <BlockRow
                            key={b.id}
                            block={b}
                            prev={day.blocks[i - 1]}
                            label={day.day}
                            onChange={(next) => setBlock(i, next)}
                            onRemove={day.blocks.length > 1 ? () => onChange({ blocks: day.blocks.filter((_, j) => j !== i) }) : undefined}
                            rulesOpen={rulesOpen === b.id}
                            onToggleRules={() => setRulesOpen(rulesOpen === b.id ? null : b.id)}
                            onRulesEverywhere={() => onRulesEverywhere(b, i)}
                        />
                    ))}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <Button
                            size="sm"
                            color="link-color"
                            iconLeading={Plus}
                            onClick={() => onChange({ blocks: [...day.blocks, nextBlock(day.blocks, template)] })}
                        >
                            Add hours
                        </Button>
                        <Dropdown.Root>
                            <Button size="sm" color="link-gray" iconLeading={Copy01} iconTrailing={ChevronDown} aria-label={`Copy ${day.day}'s hours`}>
                                Copy
                            </Button>
                            <Dropdown.Popover placement="bottom start" className="w-60">
                                <Dropdown.Menu
                                    onAction={(key) =>
                                        onCopy(key === "all" ? DAY_ORDER : key === "weekdays" ? WEEKDAY_NAMES : key === "weekends" ? WEEKEND_NAMES : [])
                                    }
                                >
                                    <Dropdown.Item id="all" label="Copy to all days" />
                                    <Dropdown.Item id="weekdays" label="Copy to weekdays (Mon–Fri)" />
                                    <Dropdown.Item id="weekends" label="Copy to weekends (Sat, Sun)" />
                                </Dropdown.Menu>
                            </Dropdown.Popover>
                        </Dropdown.Root>
                    </div>
                </div>
            ) : (
                <p className="pt-2 text-sm text-tertiary">Closed. No tee times.</p>
            )}
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  Live summary                                                       */
/* ------------------------------------------------------------------ */

const SummaryPanel = ({ draft, base, onFixAll }: { draft: HoursDraft; base: TeeSchedule; onFixAll: () => void }) => {
    const groups = groupDays(draft.days);
    const closed = draft.days.filter((d) => !d.open).map((d) => d.day);
    const week = draft.days.reduce((n, d) => n + (d.open ? dayTimes(d.blocks).length : 0), 0);
    const schedules = toSchedules(draft, base);
    const issueDays = draft.days.filter((d) => d.open && countIssues(d.blocks) > 0);
    const issues = issueDays.reduce((n, d) => n + countIssues(d.blocks), 0);

    return (
        <aside className="flex flex-col gap-4 xl:sticky xl:top-6" aria-label="Summary" data-testid="summary">
            <section className="flex flex-col gap-4 rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary">
                <div>
                    <h2 className="text-lg font-semibold text-primary">Summary</h2>
                    <p className="mt-0.5 text-sm text-tertiary tabular-nums" data-testid="week-total">
                        {plural(week, "tee time")} a week
                    </p>
                </div>
                <ul className="flex flex-col gap-3">
                    {groups.map((g) => (
                        <li key={g.days.join()} className="flex flex-col gap-0.5" data-testid="summary-line">
                            <span className="text-sm font-semibold text-primary">{dayRangeLabel(g.days)}</span>
                            <span className="text-sm text-tertiary tabular-nums">
                                {g.blocks.length > 1 ? `${plural(g.blocks.length, "block")} · ` : ""}
                                {hoursLine(g.blocks)} a day
                            </span>
                        </li>
                    ))}
                    {closed.length > 0 && (
                        <li className="flex flex-col gap-0.5">
                            <span className="text-sm font-semibold text-primary">{dayRangeLabel(closed)}</span>
                            <span className="text-sm text-tertiary">Closed</span>
                        </li>
                    )}
                </ul>

                {draft.special.length > 0 && (
                    <div className="flex flex-col gap-2 border-t border-secondary pt-4">
                        <span className="text-sm font-semibold text-primary">Special dates</span>
                        <ul className="flex flex-col gap-1.5">
                            {draft.special.map((s) => (
                                <li key={s.id} className="text-sm text-tertiary">
                                    <span className="font-medium text-secondary">{s.label || s.start || "New date"}</span> · {specialLine(s)}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {issues > 0 && (
                    <div className="flex flex-col gap-2 rounded-lg bg-warning-primary p-3 text-sm" data-testid="summary-issues">
                        <div className="flex gap-2">
                            <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-fg-warning-primary" />
                            <span className="text-warning-primary">
                                {plural(issues, "thing")} to check ({dayRangeLabel(issueDays.map((d) => d.day)).toLowerCase()}): hours that touch, or a last tee
                                time the gap doesn&apos;t reach.
                            </span>
                        </div>
                        <div className="pl-6">
                            <Button size="sm" color="link-gray" onClick={onFixAll}>
                                Fix them all
                            </Button>
                        </div>
                    </div>
                )}
            </section>

            <section className="bg-secondary_subtle flex flex-col gap-2 rounded-xl p-4 ring-1 ring-secondary ring-inset">
                <span className="text-sm font-semibold text-secondary">How Buck saves it</span>
                <p className="text-sm text-tertiary">{savesAsSentence(schedules)}</p>
                <p className="text-sm text-tertiary">Each set of hours is a part. Days with the same hours share one schedule.</p>
            </section>
        </aside>
    );
};
