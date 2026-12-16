"use client";

import { Calendar } from "@untitledui/icons";
import { SUB_COURSES, WEEKDAYS } from "@/components/application/tee-schedules/data";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { Field } from "./field";
import type { WizardState } from "./state";
import { setDaysOpen } from "./tee-time-actions";
import { ControlLabel, Group, StepHeading } from "./ui";

export const CHIP_SELECTED = "selected:z-1 selected:bg-brand-primary selected:text-brand-secondary selected:ring-brand hover:selected:bg-brand-primary";

const QUICK_DAYS: { label: string; days: number[] }[] = [
    { label: "Every day", days: [0, 1, 2, 3, 4, 5, 6] },
    { label: "Weekdays", days: [1, 2, 3, 4, 5] },
    { label: "Weekends", days: [0, 6] },
];

export type Recipe = (s: WizardState) => WizardState;

export const StepBasics = ({ state, onState }: { state: WizardState; onState: (recipe: Recipe) => void }) => {
    const schedule = state.schedule;
    const set = (next: Partial<WizardState["schedule"]>) => onState((s) => ({ ...s, schedule: { ...s.schedule, ...next } }));
    const open = WEEKDAYS.map((_, i) => i).filter((i) => !state.week[i].closed);

    return (
        <div className="flex flex-col gap-6">
            <StepHeading
                title="Basics"
                description="Name the schedule, then pick the courses and days it runs on. Add a note if golfers need to know something."
            />

            <div className="grid gap-x-4 sm:grid-cols-2">
                <Field field="name">
                    <Input
                        label="Schedule name"
                        isRequired
                        placeholder="Summer weekdays"
                        value={schedule.description}
                        onChange={(description) => set({ description })}
                    />
                </Field>
                <Field field="club">
                    <Input
                        label="Club name golfers see"
                        placeholder="Maple Ridge Golf Club"
                        value={state.clubName}
                        onChange={(clubName) => onState((s) => ({ ...s, clubName }))}
                    />
                </Field>
            </div>

            <Field field="courses">
                <ControlLabel>Courses</ControlLabel>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                    {SUB_COURSES.map((course) => (
                        <Checkbox
                            key={course}
                            label={course}
                            isSelected={schedule.subCourses.includes(course)}
                            onChange={(on) =>
                                set({
                                    subCourses: on
                                        ? SUB_COURSES.filter((c) => c === course || schedule.subCourses.includes(c))
                                        : schedule.subCourses.filter((c) => c !== course),
                                })
                            }
                        />
                    ))}
                </div>
            </Field>

            <Group title="When it runs">
                <Field field="dates">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="First day"
                            icon={Calendar}
                            placeholder="Dec 17, 2026"
                            value={schedule.startDate}
                            // The phone shows the first day, so a new first day resets the picked day.
                            onChange={(startDate) => onState((s) => ({ ...s, previewDay: null, schedule: { ...s.schedule, startDate } }))}
                        />
                        <Input label="Last day" icon={Calendar} placeholder="Mar 31, 2027" value={schedule.endDate} onChange={(endDate) => set({ endDate })} />
                    </div>
                </Field>

                <Field field="weekdays">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                        <ControlLabel id="weekdays-label">Days of the week</ControlLabel>
                        <div className="flex gap-3">
                            {QUICK_DAYS.map((q) => (
                                <Button key={q.label} size="sm" color="link-color" onClick={() => onState((s) => setDaysOpen(s, q.days))}>
                                    {q.label}
                                </Button>
                            ))}
                        </div>
                    </div>
                    <ButtonGroup
                        aria-labelledby="weekdays-label"
                        selectionMode="multiple"
                        size="sm"
                        selectedKeys={new Set(open.map(String))}
                        onSelectionChange={(keys) =>
                            onState((s) =>
                                setDaysOpen(
                                    s,
                                    WEEKDAYS.map((_, i) => i).filter((i) => keys.has(String(i))),
                                ),
                            )
                        }
                    >
                        {WEEKDAYS.map((d, i) => (
                            <ButtonGroupItem key={d} id={String(i)} aria-label={d} className={CHIP_SELECTED}>
                                {d.slice(0, 3)}
                            </ButtonGroupItem>
                        ))}
                    </ButtonGroup>
                    <p className="text-xs text-tertiary">Set each day's tee times on the next step.</p>
                </Field>
            </Group>

            <Field field="notes">
                <TextArea
                    label="Notes for golfers"
                    placeholder="Cart path only today because of the rain."
                    rows={3}
                    value={schedule.publicNotes}
                    onChange={(publicNotes) => set({ publicNotes })}
                />
            </Field>
        </div>
    );
};
