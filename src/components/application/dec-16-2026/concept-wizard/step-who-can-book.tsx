"use client";

import { Copy01 } from "@untitledui/icons";
import type { SchedulePart, TeeSchedule } from "@/components/application/tee-schedules/data";
import { CUSTOMER_TYPES, MEMBERSHIPS, TRANSPORT_TYPES } from "@/components/application/tee-schedules/data";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Toggle } from "@/components/base/toggle/toggle";
import { Field } from "./field";
import { backChoices, choicesToRange, holeChoices } from "./model";
import { CHIP_SELECTED } from "./step-basics";
import { BlockPicker, ControlLabel, Group, StepHeading } from "./ui";

const HOLES = [9, 18];

const toggleIn = (list: string[], item: string, on: boolean, order: string[]) => order.filter((x) => (x === item ? on : list.includes(x)));

const CheckList = ({ options, value, onChange }: { options: string[]; value: string[]; onChange: (next: string[]) => void }) => (
    <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {options.map((o) => (
            <Checkbox key={o} label={o} isSelected={value.includes(o)} onChange={(on) => onChange(toggleIn(value, o, on, options))} />
        ))}
    </div>
);

export const StepWhoCanBook = ({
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
    const setFilters = (next: Partial<SchedulePart["filters"]>) => set({ filters: { ...part.filters, ...next } });
    const front = holeChoices(part.holes.frontMin, part.holes.frontMax);
    const back = backChoices(part);
    const copyToAll = () =>
        onChange({
            parts: schedule.parts.map((p) => ({ ...p, holes: { ...part.holes }, minPlayers: part.minPlayers, filters: { ...part.filters } })),
        });

    return (
        <div className="flex flex-col gap-6">
            <StepHeading
                title="Who can book"
                description="Set the holes, the smallest group and who can book each block. Leave a list empty to let everyone in."
                action={
                    schedule.parts.length > 1 ? (
                        <Button size="sm" color="secondary" iconLeading={Copy01} onClick={copyToAll}>
                            Use these for every block
                        </Button>
                    ) : undefined
                }
            />

            <BlockPicker schedule={schedule} value={i} onChange={onActiveBlock} />

            <Group title="Holes">
                <Field field="holes" block={i}>
                    <ControlLabel id="front-holes-label">Starting on hole 1, golfers can play</ControlLabel>
                    <ButtonGroup
                        size="sm"
                        selectionMode="multiple"
                        aria-labelledby="front-holes-label"
                        selectedKeys={new Set(front.map(String))}
                        onSelectionChange={(keys) => {
                            const [min, max] = choicesToRange(HOLES.filter((h) => keys.has(String(h))));
                            set({ holes: { ...part.holes, frontMin: min, frontMax: max } });
                        }}
                    >
                        {HOLES.map((h) => (
                            <ButtonGroupItem key={h} id={String(h)} className={CHIP_SELECTED}>
                                {h} holes
                            </ButtonGroupItem>
                        ))}
                    </ButtonGroup>
                    <p className="text-xs text-tertiary">Pick none to let golfers choose 9 or 18.</p>
                </Field>

                <Field field="backNine" block={i}>
                    <Toggle
                        label="Also start groups on hole 10"
                        hint="Doubles the groups each tee time can hold."
                        isSelected={back.length > 0}
                        onChange={(on) => set({ holes: { ...part.holes, backMin: on ? 9 : null, backMax: on ? 9 : null } })}
                    />
                    {back.length > 0 && (
                        <ButtonGroup
                            size="sm"
                            selectionMode="multiple"
                            aria-label="Starting on hole 10, golfers can play"
                            selectedKeys={new Set(back.map(String))}
                            disallowEmptySelection
                            onSelectionChange={(keys) => {
                                const [min, max] = choicesToRange(HOLES.filter((h) => keys.has(String(h))));
                                set({ holes: { ...part.holes, backMin: min, backMax: max } });
                            }}
                        >
                            {HOLES.map((h) => (
                                <ButtonGroupItem key={h} id={String(h)} className={CHIP_SELECTED}>
                                    {h} holes
                                </ButtonGroupItem>
                            ))}
                        </ButtonGroup>
                    )}
                </Field>
            </Group>

            <Field field="minPlayers" block={i}>
                <ControlLabel id="min-players-label">Smallest group golfers can book</ControlLabel>
                <ButtonGroup
                    size="sm"
                    aria-labelledby="min-players-label"
                    selectedKeys={new Set([String(part.minPlayers)])}
                    disallowEmptySelection
                    onSelectionChange={(keys) => {
                        const k = [...keys][0];
                        if (k !== undefined) set({ minPlayers: Number(k) });
                    }}
                >
                    {[1, 2, 3, 4].map((n) => (
                        <ButtonGroupItem key={n} id={String(n)} className={CHIP_SELECTED}>
                            {n} {n === 1 ? "player" : "players"}
                        </ButtonGroupItem>
                    ))}
                </ButtonGroup>
            </Field>

            <Group title="Only some golfers" description="Leave these empty and anyone can book.">
                <Field field="memberships" block={i}>
                    <ControlLabel>Memberships</ControlLabel>
                    <CheckList options={MEMBERSHIPS} value={part.filters.memberships} onChange={(memberships) => setFilters({ memberships })} />
                </Field>
                <Field field="customerTypes" block={i}>
                    <ControlLabel>Kinds of golfers</ControlLabel>
                    <CheckList options={CUSTOMER_TYPES} value={part.filters.customerTypes} onChange={(customerTypes) => setFilters({ customerTypes })} />
                </Field>
            </Group>

            <Field field="transport" block={i}>
                <ControlLabel>Getting around the course</ControlLabel>
                <CheckList options={TRANSPORT_TYPES} value={part.filters.transportTypes} onChange={(transportTypes) => setFilters({ transportTypes })} />
            </Field>
        </div>
    );
};
