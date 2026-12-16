"use client";

import { useEffect, useRef, useState } from "react";
import {
    Announcement02,
    Calendar,
    Check,
    Copy06,
    Flag01,
    LayersThree01,
    MagicWand02,
    Menu01,
    PlusCircle,
    Save01,
    Settings01,
    Sun,
    Trash01,
    XClose,
} from "@untitledui/icons";
import { Button as AriaButton, TextArea as AriaTextArea, TextField as AriaTextField } from "react-aria-components";
import { PageHeader } from "@/components/application/screen-kit";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "@/components/base/buttons/button";
import { Label } from "@/components/base/input/label";
import { cx } from "@/utils/cx";
import { NEW_SCHEDULE, SUB_COURSES, type SchedulePart, type TeeSchedule, WEEKDAYS } from "./data";
import { Card, Grid, LegacyClockText, LegacyMulti, LegacyNumber, LegacyText, LegacyTime, LegacyToggle, SectionTitle, trailing } from "./legacy-fields";
import { LegacyPartCard } from "./legacy-part-card";

/*
 * A faithful, clickable port of today's Buck "Tee Schedules" editor (Golf › Tee Sheet › Tee
 * Schedules › Create New Schedule). Layout, labels and quirks follow the production screen on
 * purpose: the Gap fields are typed as "00:10:00", Stop is "the time the gap runs up to", and
 * the "Online" fields only exist on Part 1. It's the "before" for the Dec 16 review.
 */

const CLUB = "The Dunes of Delgado PROD";
const USER = { name: "Avery Robertson", role: "Course Admin", initials: "AR" };

/** What each schedule field does, shown in the "?" tooltips. */
const TIPS = {
    description: "Name of this schedule. Staff see it in the schedule list and calendar.",
    startDate: "First day this schedule builds the tee sheet.",
    endDate: "Last day this schedule builds the tee sheet.",
    weekdays: "Days of the week this schedule applies to, between the start and end dates.",
    forMainCourse: "Build tee times for the main course.",
    subCourses: "Sub-courses (nines) that get tee times from this schedule.",
    nineHoleBlockCount: "How many tee times a 9-hole round blocks on the back nine.",
    isDefault: "Use this schedule on any day no other schedule covers.",
    overrideAll: "Win over every other schedule on the same days.",
    additionalDates: "Extra date ranges this schedule also applies to.",
    publicNotes: "Shown to golfers when they book online on these days.",
    timeAfterSunrise: "How long after sunrise the first tee time is, as hours:minutes:seconds.",
    isBeforeSunrise: "Count the time above before sunrise instead of after.",
    timeBeforeSunset: "How long before sunset the last tee time is, as hours:minutes:seconds.",
    isAfterSunset: "Count the time above after sunset instead of before.",
    splitTee: "Start groups on hole 1 and hole 10 at the same time.",
    splitCount: "How many tee times run split before going back to hole 1 only.",
    splitTee2: "Turn on a second split-tee window later in the day.",
    splitCount2: "How many tee times run split in the second window.",
    hardStart2: "When the second split-tee window starts.",
    hardStop2: "When the second split-tee window ends.",
    gap2: "Time between tee times in the second window, as hours:minutes:seconds.",
    shotgunGroups2: "Groups per hole if the second window is a shotgun start.",
};

const clone = <T,>(value: T): T => structuredClone(value);

let partSeq = 100;

const newPart = (after: SchedulePart | undefined): SchedulePart => {
    const start = after ? after.stop : 7 * 60;
    return {
        id: `part-${++partSeq}`,
        description: "",
        color: "",
        start,
        atSunrise: false,
        online: null,
        gap: 10,
        stop: Math.min(start + 3 * 60, 23 * 60 + 59),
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
    };
};

type Tab = "list" | "calendar" | "editor";

export interface LegacyScheduleEditorProps {
    /** The schedule the editor opens on. */
    schedule: TeeSchedule;
    /** Scroll the page so this part's card is at the top on load (e.g. 2 shows parts 2 and 3). */
    scrollToPart?: number;
}

export const LegacyScheduleEditor = ({ schedule: initial, scrollToPart }: LegacyScheduleEditorProps) => {
    const [schedule, setSchedule] = useState<TeeSchedule>(() => clone(initial));
    const [tab, setTab] = useState<Tab>("editor");
    const [isEditorOpen, setIsEditorOpen] = useState(true);
    const [showLegacy, setShowLegacy] = useState(true);
    const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
    const [savedAt, setSavedAt] = useState<string | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const partsRef = useRef<HTMLDivElement>(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    useEffect(() => {
        if (!scrollToPart) return;
        const t = setTimeout(() => {
            partsRef.current?.querySelector(`[data-part="${scrollToPart}"]`)?.scrollIntoView({ block: "start" });
        }, 150);
        return () => clearTimeout(t);
    }, [scrollToPart]);

    const touch = () => {
        if (saveState === "saved") setSaveState("idle");
    };

    const update = (patch: Partial<TeeSchedule>) => {
        touch();
        setSchedule((s) => ({ ...s, ...patch }));
    };
    const updateSunrise = (patch: Partial<TeeSchedule["sunrise"]>) => update({ sunrise: { ...schedule.sunrise, ...patch } });
    const updateLegacy = (patch: Partial<TeeSchedule["legacy"]>) => update({ legacy: { ...schedule.legacy, ...patch } });
    const updatePart = (index: number, patch: Partial<SchedulePart>) => {
        touch();
        setSchedule((s) => ({ ...s, parts: s.parts.map((p, i) => (i === index ? { ...p, ...patch } : p)) }));
    };
    const addPart = () => {
        touch();
        setSchedule((s) => ({ ...s, parts: [...s.parts, newPart(s.parts[s.parts.length - 1])] }));
    };
    const deletePart = (index: number) => {
        touch();
        setSchedule((s) => ({ ...s, parts: s.parts.filter((_, i) => i !== index) }));
    };

    const openSchedule = (next: TeeSchedule) => {
        clearTimeout(timer.current);
        setSchedule(clone(next));
        setSaveState("idle");
        setSavedAt(null);
        setShowLegacy(true);
        setIsEditorOpen(true);
        setTab("editor");
    };

    const save = () => {
        setSaveState("saving");
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            setSaveState("saved");
            setSavedAt(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
        }, 600);
    };

    const tabLabel = schedule.description.trim() || "New Schedule";

    // Additional dates: there's always one (empty) row to type into, like today.
    const dateRows = schedule.additionalDates.length ? schedule.additionalDates : [{ start: "", end: "" }];
    const setDateRow = (i: number, patch: Partial<{ start: string; end: string }>) =>
        update({ additionalDates: dateRows.map((row, r) => (r === i ? { ...row, ...patch } : row)) });

    return (
        <div className="flex min-h-screen flex-col bg-secondary">
            {/* Top bar: club + signed-in user */}
            <div className="flex h-16 shrink-0 items-center justify-end gap-6 border-b border-secondary bg-primary px-6 lg:px-8">
                <span className="text-sm text-tertiary">{CLUB}</span>
                <div className="flex items-center gap-2.5">
                    <Avatar size="sm" initials={USER.initials} alt={USER.name} />
                    <div className="flex flex-col leading-tight">
                        <span className="text-sm font-medium text-secondary">{USER.name}</span>
                        <span className="text-xs text-tertiary">{USER.role}</span>
                    </div>
                </div>
            </div>

            <PageHeader
                title="Tee Schedules"
                subtitle="The templates the daily tee sheet is generated from."
                action={
                    <div className="flex items-center gap-5">
                        <Button size="md" color="link-color" iconLeading={PlusCircle} onClick={() => openSchedule(NEW_SCHEDULE)}>
                            New
                        </Button>
                        <Button size="md" color="link-color" iconLeading={MagicWand02}>
                            Designer (Beta)
                        </Button>
                        <Button
                            size="md"
                            color="link-color"
                            iconLeading={Copy06}
                            onClick={() =>
                                openSchedule({ ...schedule, id: `${schedule.id}-copy`, description: `${schedule.description || "New Schedule"} (copy)` })
                            }
                        >
                            Clone
                        </Button>
                    </div>
                }
            />

            {/* Tabs */}
            <div className="flex items-end gap-1 border-b border-secondary bg-primary px-6 pt-3 lg:px-8" role="tablist" aria-label="Tee schedules">
                <TabButton icon={Menu01} label="List" isActive={tab === "list"} onPress={() => setTab("list")} />
                <TabButton icon={Calendar} label="Calendar" isActive={tab === "calendar"} onPress={() => setTab("calendar")} />
                {isEditorOpen && (
                    <TabButton
                        icon={Flag01}
                        label={tabLabel}
                        isActive={tab === "editor"}
                        onPress={() => setTab("editor")}
                        onClose={() => {
                            setIsEditorOpen(false);
                            setTab("list");
                        }}
                    />
                )}
            </div>

            {tab !== "editor" ? (
                <div className="flex flex-1 items-start justify-center p-8">
                    <Card className="flex max-w-md flex-col items-start gap-3">
                        <p className="text-md font-semibold text-primary">{tab === "list" ? "Schedule list" : "Schedule calendar"}</p>
                        <p className="text-sm text-tertiary">
                            This port covers the editor only. The {tab === "list" ? "list" : "calendar"} lives in Golf › Tee Schedules.
                        </p>
                        <Button size="sm" color="secondary" onClick={() => openSchedule(initial)}>
                            Open {initial.description || "New Schedule"}
                        </Button>
                    </Card>
                </div>
            ) : (
                <>
                    <div className="grid flex-1 grid-cols-1 items-start gap-6 p-6 xl:grid-cols-[minmax(0,10fr)_minmax(0,11fr)]">
                        {/* Left column */}
                        <div className="flex min-w-0 flex-col gap-4">
                            <SectionTitle icon={Flag01}>Schedule</SectionTitle>
                            <Card className="flex flex-col gap-4">
                                <LegacyText
                                    label="Description"
                                    tooltip={TIPS.description}
                                    value={schedule.description}
                                    onChange={(description) => update({ description })}
                                />
                                <Grid>
                                    <LegacyText
                                        label="Start Date"
                                        tooltip={TIPS.startDate}
                                        value={schedule.startDate}
                                        onChange={(startDate) => update({ startDate })}
                                        trailing={trailing.calendar}
                                    />
                                    <LegacyText
                                        label="End Date"
                                        tooltip={TIPS.endDate}
                                        value={schedule.endDate}
                                        onChange={(endDate) => update({ endDate })}
                                        trailing={trailing.calendar}
                                    />
                                    <LegacyMulti
                                        label="Weekdays"
                                        tooltip={TIPS.weekdays}
                                        options={WEEKDAYS}
                                        value={schedule.weekdays}
                                        onChange={(weekdays) => update({ weekdays })}
                                    />
                                    <LegacyToggle
                                        label="For Main Course"
                                        tooltip={TIPS.forMainCourse}
                                        isSelected={schedule.forMainCourse}
                                        onChange={(forMainCourse) => update({ forMainCourse })}
                                    />
                                    <LegacyMulti
                                        label="Sub-Courses"
                                        tooltip={TIPS.subCourses}
                                        options={SUB_COURSES}
                                        value={schedule.subCourses}
                                        onChange={(subCourses) => update({ subCourses })}
                                    />
                                    <LegacyNumber
                                        label="9 Hole Block Count"
                                        tooltip={TIPS.nineHoleBlockCount}
                                        value={schedule.nineHoleBlockCount}
                                        onChange={(v) => update({ nineHoleBlockCount: v ?? 0 })}
                                    />
                                    <LegacyToggle
                                        label="Is Default"
                                        tooltip={TIPS.isDefault}
                                        isSelected={schedule.isDefault}
                                        onChange={(isDefault) => update({ isDefault })}
                                    />
                                    <LegacyToggle
                                        label="Override All"
                                        tooltip={TIPS.overrideAll}
                                        isSelected={schedule.overrideAll}
                                        onChange={(overrideAll) => update({ overrideAll })}
                                    />
                                </Grid>

                                {/* Additional dates */}
                                <div className="flex flex-col gap-3 rounded-lg bg-secondary p-4 ring-1 ring-secondary ring-inset">
                                    <p className="flex items-center gap-2 text-md font-medium text-primary">
                                        <Calendar className="size-4 text-fg-primary" aria-hidden="true" />
                                        Additional Dates (optional)
                                    </p>
                                    {dateRows.map((row, i) => (
                                        <div key={i} className="flex items-end gap-4">
                                            <LegacyText
                                                label="Start"
                                                tooltip={TIPS.additionalDates}
                                                value={row.start}
                                                onChange={(start) => setDateRow(i, { start })}
                                                trailing={trailing.calendar}
                                                className="w-48"
                                            />
                                            <LegacyText
                                                label="End"
                                                tooltip={TIPS.additionalDates}
                                                value={row.end}
                                                onChange={(end) => setDateRow(i, { end })}
                                                trailing={trailing.calendar}
                                                className="w-48"
                                            />
                                            {i === dateRows.length - 1 ? (
                                                <IconButton
                                                    label="Add another date range"
                                                    onPress={() => update({ additionalDates: [...dateRows, { start: "", end: "" }] })}
                                                    tone="add"
                                                />
                                            ) : (
                                                <IconButton
                                                    label="Remove this date range"
                                                    onPress={() => update({ additionalDates: dateRows.filter((_, r) => r !== i) })}
                                                    tone="delete"
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <AriaTextField
                                    value={schedule.publicNotes}
                                    onChange={(publicNotes) => update({ publicNotes })}
                                    className="flex flex-col gap-1.5"
                                >
                                    <Label tooltip={TIPS.publicNotes}>
                                        <Announcement02 className="mr-1 size-4 text-fg-secondary" aria-hidden="true" />
                                        Public Notes
                                    </Label>
                                    <AriaTextArea
                                        rows={4}
                                        className="w-full resize-y rounded-lg bg-primary px-3 py-2 text-md text-primary shadow-xs ring-1 ring-primary outline-hidden ring-inset placeholder:text-placeholder focus:ring-2 focus:ring-brand"
                                    />
                                </AriaTextField>
                            </Card>

                            <SectionTitle icon={Sun}>Sunrise / Sunset</SectionTitle>
                            <Card>
                                <Grid>
                                    <LegacyClockText
                                        label="Time After Sunrise"
                                        tooltip={TIPS.timeAfterSunrise}
                                        value={schedule.sunrise.timeAfterSunrise}
                                        onCommit={(timeAfterSunrise) => updateSunrise({ timeAfterSunrise })}
                                    />
                                    <LegacyToggle
                                        label="Is Before Sunrise"
                                        tooltip={TIPS.isBeforeSunrise}
                                        isSelected={schedule.sunrise.isBeforeSunrise}
                                        onChange={(isBeforeSunrise) => updateSunrise({ isBeforeSunrise })}
                                    />
                                    <LegacyClockText
                                        label="Time Before Sunset"
                                        tooltip={TIPS.timeBeforeSunset}
                                        value={schedule.sunrise.timeBeforeSunset}
                                        onCommit={(timeBeforeSunset) => updateSunrise({ timeBeforeSunset })}
                                    />
                                    <LegacyToggle
                                        label="Is After Sunset"
                                        tooltip={TIPS.isAfterSunset}
                                        isSelected={schedule.sunrise.isAfterSunset}
                                        onChange={(isAfterSunset) => updateSunrise({ isAfterSunset })}
                                    />
                                </Grid>
                            </Card>

                            {showLegacy ? (
                                <>
                                    <SectionTitle
                                        icon={Settings01}
                                        action={
                                            <AriaButton
                                                aria-label="Remove legacy settings"
                                                onPress={() => setShowLegacy(false)}
                                                className="flex cursor-pointer items-center rounded-md p-0.5 text-fg-error-secondary outline-focus-ring transition duration-100 ease-linear hover:text-fg-error-primary focus-visible:outline-2"
                                            >
                                                <Trash01 className="size-4" aria-hidden="true" />
                                            </AriaButton>
                                        }
                                    >
                                        Legacy Settings
                                    </SectionTitle>
                                    <Card>
                                        <Grid>
                                            <LegacyToggle
                                                label="Split Tee"
                                                tooltip={TIPS.splitTee}
                                                isSelected={schedule.legacy.splitTee}
                                                onChange={(splitTee) => updateLegacy({ splitTee })}
                                            />
                                            <LegacyNumber
                                                label="Split Count"
                                                tooltip={TIPS.splitCount}
                                                value={schedule.legacy.splitCount}
                                                onChange={(v) => updateLegacy({ splitCount: v ?? 0 })}
                                            />
                                            <LegacyToggle
                                                label="Split Tee 2"
                                                tooltip={TIPS.splitTee2}
                                                isSelected={schedule.legacy.splitTee2}
                                                onChange={(splitTee2) => updateLegacy({ splitTee2 })}
                                            />
                                            <LegacyNumber
                                                label="Split Count 2"
                                                tooltip={TIPS.splitCount2}
                                                value={schedule.legacy.splitCount2}
                                                onChange={(splitCount2) => updateLegacy({ splitCount2 })}
                                            />
                                            <LegacyTime
                                                label="Hard Start 2"
                                                tooltip={TIPS.hardStart2}
                                                value={schedule.legacy.hardStart2}
                                                onChange={(hardStart2) => updateLegacy({ hardStart2 })}
                                            />
                                            <LegacyTime
                                                label="Hard Stop 2"
                                                tooltip={TIPS.hardStop2}
                                                value={schedule.legacy.hardStop2}
                                                onChange={(hardStop2) => updateLegacy({ hardStop2 })}
                                            />
                                            <LegacyClockText
                                                label="Gap 2"
                                                tooltip={TIPS.gap2}
                                                value={schedule.legacy.gap2}
                                                onCommit={(gap2) => updateLegacy({ gap2 })}
                                            />
                                            <LegacyNumber
                                                label="Shotgun Groups 2"
                                                tooltip={TIPS.shotgunGroups2}
                                                value={schedule.legacy.shotgunGroups2}
                                                onChange={(shotgunGroups2) => updateLegacy({ shotgunGroups2 })}
                                                showHash={false}
                                            />
                                        </Grid>
                                    </Card>
                                </>
                            ) : (
                                <div className="flex items-center gap-3 text-sm text-tertiary">
                                    Legacy settings removed.
                                    <Button size="sm" color="link-color" onClick={() => setShowLegacy(true)}>
                                        Undo
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Right column: parts */}
                        <div ref={partsRef} className="flex min-w-0 flex-col gap-4">
                            <SectionTitle icon={LayersThree01} action={<IconButton label="Add a part" onPress={addPart} tone="add" />}>
                                Parts
                            </SectionTitle>
                            {schedule.parts.map((part, i) => (
                                <div key={part.id} className="scroll-mt-4">
                                    <LegacyPartCard part={part} index={i} onChange={(patch) => updatePart(i, patch)} onDelete={() => deletePart(i)} />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Save bar */}
                    <div className="sticky bottom-0 z-10 flex items-center justify-end gap-3 border-t border-secondary bg-primary px-6 py-3 lg:px-8">
                        {saveState === "saved" && savedAt && (
                            <span role="status" className="flex items-center gap-1.5 text-sm text-success-primary">
                                <Check className="size-4" aria-hidden="true" />
                                Saved at {savedAt}
                            </span>
                        )}
                        <Button
                            size="md"
                            iconLeading={saveState === "saved" ? Check : Save01}
                            isLoading={saveState === "saving"}
                            showTextWhileLoading
                            onClick={save}
                        >
                            {saveState === "saved" ? "Saved" : "Save"}
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
};

const IconButton = ({ label, onPress, tone }: { label: string; onPress: () => void; tone: "add" | "delete" }) => (
    <AriaButton
        aria-label={label}
        onPress={onPress}
        className={cx(
            "mb-2.5 flex cursor-pointer items-center rounded-full outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2",
            tone === "add" ? "text-fg-brand-primary hover:text-fg-brand-secondary" : "text-fg-error-secondary hover:text-fg-error-primary",
        )}
    >
        {tone === "add" ? <PlusCircle className="size-5" aria-hidden="true" /> : <XClose className="size-5" aria-hidden="true" />}
    </AriaButton>
);

const TabButton = ({
    icon: Icon,
    label,
    isActive,
    onPress,
    onClose,
}: {
    icon: typeof Menu01;
    label: string;
    isActive: boolean;
    onPress: () => void;
    onClose?: () => void;
}) => (
    <div
        className={cx(
            "-mb-px flex items-center gap-2 rounded-t-lg border px-3 transition duration-100 ease-linear",
            isActive ? "border-secondary border-b-transparent bg-secondary" : "border-transparent",
        )}
    >
        <button
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={onPress}
            className={cx(
                "flex cursor-pointer items-center gap-2 py-2.5 text-sm font-semibold outline-focus-ring focus-visible:outline-2",
                isActive ? "text-primary" : "text-secondary hover:text-primary",
            )}
        >
            <Icon className="size-4 text-fg-secondary" aria-hidden="true" />
            {label}
        </button>
        {onClose && (
            <AriaButton
                aria-label={`Close ${label}`}
                onPress={onClose}
                className="flex cursor-pointer items-center rounded-sm p-0.5 text-fg-quaternary outline-focus-ring hover:text-fg-quaternary_hover focus-visible:outline-2"
            >
                <XClose className="size-4" aria-hidden="true" />
            </AriaButton>
        )}
    </div>
);
