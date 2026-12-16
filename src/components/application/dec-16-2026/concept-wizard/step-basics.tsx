"use client";

import { Calendar } from "@untitledui/icons";
import type { TeeSchedule } from "@/components/application/tee-schedules/data";
import { SUB_COURSES, WEEKDAYS } from "@/components/application/tee-schedules/data";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { Field } from "./field";
import { ControlLabel, Group, StepHeading } from "./ui";

export const CHIP_SELECTED = "selected:z-1 selected:bg-brand-primary selected:text-brand-secondary selected:ring-brand hover:selected:bg-brand-primary";

const QUICK_DAYS: { label: string; days: string[] }[] = [
    { label: "Every day", days: WEEKDAYS },
    { label: "Weekdays", days: WEEKDAYS.slice(1, 6) },
    { label: "Weekends", days: ["Sunday", "Saturday"] },
];

export const StepBasics = ({ schedule, onChange }: { schedule: TeeSchedule; onChange: (next: Partial<TeeSchedule>) => void }) => (
    <div className="flex flex-col gap-6">
        <StepHeading title="Basics" description="Name the schedule, then pick the courses and days it runs on. Add a note if golfers need to know something." />

        <Field field="name">
            <Input
                label="Schedule name"
                isRequired
                placeholder="Summer weekdays"
                value={schedule.description}
                onChange={(description) => onChange({ description })}
            />
        </Field>

        <Field field="courses">
            <ControlLabel>Courses</ControlLabel>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
                {SUB_COURSES.map((course) => (
                    <Checkbox
                        key={course}
                        label={course}
                        isSelected={schedule.subCourses.includes(course)}
                        onChange={(on) =>
                            onChange({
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
                        placeholder="Dec 10, 2026"
                        value={schedule.startDate}
                        onChange={(startDate) => onChange({ startDate })}
                    />
                    <Input label="Last day" icon={Calendar} placeholder="Dec 31, 2026" value={schedule.endDate} onChange={(endDate) => onChange({ endDate })} />
                </div>
            </Field>

            <Field field="weekdays">
                <div className="flex flex-wrap items-end justify-between gap-2">
                    <ControlLabel id="weekdays-label">Days of the week</ControlLabel>
                    <div className="flex gap-3">
                        {QUICK_DAYS.map((q) => (
                            <Button key={q.label} size="sm" color="link-color" onClick={() => onChange({ weekdays: q.days })}>
                                {q.label}
                            </Button>
                        ))}
                    </div>
                </div>
                <ButtonGroup
                    aria-labelledby="weekdays-label"
                    selectionMode="multiple"
                    size="sm"
                    selectedKeys={new Set(schedule.weekdays)}
                    onSelectionChange={(keys) => onChange({ weekdays: WEEKDAYS.filter((d) => keys.has(d)) })}
                >
                    {WEEKDAYS.map((d) => (
                        <ButtonGroupItem key={d} id={d} aria-label={d} className={CHIP_SELECTED}>
                            {d.slice(0, 3)}
                        </ButtonGroupItem>
                    ))}
                </ButtonGroup>
            </Field>
        </Group>

        <Field field="notes">
            <TextArea
                label="Notes for golfers"
                placeholder="Cart path only today because of the rain."
                rows={3}
                value={schedule.publicNotes}
                onChange={(publicNotes) => onChange({ publicNotes })}
            />
        </Field>
    </div>
);
