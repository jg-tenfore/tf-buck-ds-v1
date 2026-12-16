"use client";

import { CoinsStacked01, FilterFunnel01, Flag01, PlayCircle, PlusCircle, SlashCircle01, StopCircle, Trash01 } from "@untitledui/icons";
import { Button as AriaButton } from "react-aria-components";
import { cx } from "@/utils/cx";
import { CUSTOMER_TYPES, MEMBERSHIPS, type SchedulePart, TRANSPORT_TYPES, clockToGap, gapToClock } from "./data";
import { Card, Grid, LegacyClockText, LegacyHoles, LegacyMulti, LegacyNumber, LegacyText, LegacyTime, LegacyToggle, SubGroup, trailing } from "./legacy-fields";

/** What each part field does, shown in the "?" tooltips. */
const TIPS = {
    description: "Name for this part of the day. Shows on the tee sheet next to its times.",
    color: "Colour used for this part's tee times on the tee sheet.",
    startTime: "First tee time of this part.",
    atSunrise: "Start this part at sunrise instead of a set time.",
    startOnline: "When this part's tee times open to golfers online. Empty means the same as the start time.",
    gap: "Time between tee times, as hours:minutes:seconds. 00:10:00 is every 10 minutes.",
    stopTime: "Tee times are added every gap until this time. A tee time that lands on it is kept.",
    atSunset: "Stop this part at sunset instead of a set time.",
    atTeeTime: "Stop after this many tee times instead of at a time.",
    stopOnline: "Last time golfers can book this part online.",
    minutesBeforeSunset: "Block tee times that start within this many minutes of sunset.",
    teeTimesBeforeSunset: "Block this many tee times before sunset.",
    disableReserve: "Block the auto-blocked tee times for staff too, not only online.",
    frontMin: "Fewest holes a golfer can book when starting on the front nine.",
    frontMax: "Most holes a golfer can book when starting on the front nine.",
    backMin: "Fewest holes a golfer can book when starting on the back nine.",
    backMax: "Most holes a golfer can book when starting on the back nine.",
    restrictOnlineOnly: "Apply this part's limits to online bookings only. Staff can still book anything.",
    minPlayers: "Fewest players a booking needs in this part.",
    shotgunGroups: "Groups per hole when this part runs as a shotgun start.",
    memberships: "Only these memberships can book this part. Empty means everyone.",
    customerTypes: "Only these customer types can book this part. Empty means everyone.",
    transportTypes: "Transportation offered in this part, such as Cart or Walking.",
    quotaLabel: "What this quota limits, such as Online or Outside play.",
    quotaAmount: "Most tee times this quota can sell in this part.",
};

interface PartCardProps {
    part: SchedulePart;
    index: number;
    onChange: (patch: Partial<SchedulePart>) => void;
    onDelete: () => void;
}

export const LegacyPartCard = ({ part, index, onChange, onDelete }: PartCardProps) => {
    const isFirst = index === 0;
    const n = index + 1;
    const autoBlocks = part.autoBlocks ?? { minutesBeforeSunset: null, teeTimesBeforeSunset: null, disableReserve: false };

    const setHoles = (patch: Partial<SchedulePart["holes"]>) => onChange({ holes: { ...part.holes, ...patch } });
    const setFilters = (patch: Partial<SchedulePart["filters"]>) => onChange({ filters: { ...part.filters, ...patch } });

    const gapField = (
        <LegacyClockText
            label="Gap"
            tooltip={TIPS.gap}
            value={gapToClock(part.gap)}
            onCommit={(text) => {
                const minutes = /^\d{1,2}:\d{1,2}(:\d{1,2})?$/.test(text.trim()) ? clockToGap(text.trim()) : NaN;
                // Like today, anything that isn't a clock is thrown away and the old gap comes back.
                onChange({ gap: Number.isFinite(minutes) && minutes > 0 ? minutes : part.gap });
            }}
        />
    );

    return (
        <Card className="flex flex-col gap-4 p-4" data-part={n}>
            <div className="flex items-center justify-between rounded-md bg-secondary px-3 py-2">
                <h3 className="text-sm font-semibold text-primary">Part {n}</h3>
                {!isFirst && (
                    <AriaButton
                        aria-label={`Delete part ${n}`}
                        onPress={onDelete}
                        className="flex cursor-pointer items-center rounded-md p-0.5 text-fg-error-secondary outline-focus-ring transition duration-100 ease-linear hover:text-fg-error-primary focus-visible:outline-2"
                    >
                        <Trash01 className="size-4" aria-hidden="true" />
                    </AriaButton>
                )}
            </div>

            <Grid cols={4}>
                <LegacyText
                    label="Description"
                    tooltip={TIPS.description}
                    value={part.description}
                    onChange={(description) => onChange({ description })}
                    className="sm:col-span-2 lg:col-span-3"
                />
                <LegacyText label="Color" tooltip={TIPS.color} value={part.color} onChange={(color) => onChange({ color })} />
            </Grid>

            <SubGroup icon={PlayCircle} title="Start" isFirst>
                <Grid cols={4}>
                    <LegacyTime label="Time" tooltip={TIPS.startTime} value={part.start} onChange={(v) => v !== null && onChange({ start: v })} />
                    {isFirst && (
                        <LegacyToggle
                            label="At Sunrise"
                            tooltip={TIPS.atSunrise}
                            isSelected={part.atSunrise}
                            onChange={(atSunrise) => onChange({ atSunrise })}
                            locked
                        />
                    )}
                    {isFirst && <LegacyTime label="Online" tooltip={TIPS.startOnline} value={part.online} onChange={(online) => onChange({ online })} />}
                    {gapField}
                </Grid>
            </SubGroup>

            <SubGroup icon={StopCircle} title="Stop">
                <Grid cols={4}>
                    <LegacyTime label="Time" tooltip={TIPS.stopTime} value={part.stop} onChange={(v) => v !== null && onChange({ stop: v })} />
                    <LegacyToggle label="At Sunset" tooltip={TIPS.atSunset} isSelected={part.atSunset} onChange={(atSunset) => onChange({ atSunset })} locked />
                    <LegacyNumber
                        label="At Tee Time #"
                        tooltip={TIPS.atTeeTime}
                        value={part.atTeeTimeNumber}
                        onChange={(atTeeTimeNumber) => onChange({ atTeeTimeNumber })}
                        showHash={false}
                    />
                    {isFirst && (
                        <LegacyTime label="Online" tooltip={TIPS.stopOnline} value={part.onlineStop} onChange={(onlineStop) => onChange({ onlineStop })} />
                    )}
                </Grid>
            </SubGroup>

            {!isFirst && (
                <SubGroup icon={SlashCircle01} title="Auto Blocks">
                    <Grid cols={4}>
                        <LegacyText
                            label="Minutes Before Sunset"
                            tooltip={TIPS.minutesBeforeSunset}
                            value={autoBlocks.minutesBeforeSunset === null ? "" : String(autoBlocks.minutesBeforeSunset)}
                            onChange={() => undefined}
                            trailing={trailing.lock}
                            isDisabled
                        />
                        <LegacyText
                            label="Tee Times Before Sunset"
                            tooltip={TIPS.teeTimesBeforeSunset}
                            value={autoBlocks.teeTimesBeforeSunset === null ? "" : String(autoBlocks.teeTimesBeforeSunset)}
                            onChange={() => undefined}
                            trailing={trailing.lock}
                            isDisabled
                        />
                        <LegacyToggle
                            label="Disable Reserve"
                            tooltip={TIPS.disableReserve}
                            isSelected={autoBlocks.disableReserve}
                            onChange={(disableReserve) => onChange({ autoBlocks: { ...autoBlocks, disableReserve } })}
                        />
                    </Grid>
                </SubGroup>
            )}

            <SubGroup icon={Flag01} title="Holes">
                <Grid cols={4}>
                    <LegacyHoles label="Front Minimum" tooltip={TIPS.frontMin} value={part.holes.frontMin} onChange={(frontMin) => setHoles({ frontMin })} />
                    <LegacyHoles label="Front Maximum" tooltip={TIPS.frontMax} value={part.holes.frontMax} onChange={(frontMax) => setHoles({ frontMax })} />
                    <LegacyHoles label="Back Minimum" tooltip={TIPS.backMin} value={part.holes.backMin} onChange={(backMin) => setHoles({ backMin })} />
                    <LegacyHoles label="Back Maximum" tooltip={TIPS.backMax} value={part.holes.backMax} onChange={(backMax) => setHoles({ backMax })} />
                    <LegacyToggle
                        label="Restrict Online Only"
                        tooltip={TIPS.restrictOnlineOnly}
                        isSelected={part.restrictOnlineOnly}
                        onChange={(restrictOnlineOnly) => onChange({ restrictOnlineOnly })}
                    />
                    <LegacyNumber
                        label="Min. Players"
                        tooltip={TIPS.minPlayers}
                        value={part.minPlayers}
                        onChange={(v) => onChange({ minPlayers: v ?? 0 })}
                        showHash={false}
                    />
                    <LegacyNumber
                        label="Shotgun Groups"
                        tooltip={TIPS.shotgunGroups}
                        value={part.shotgunGroups}
                        onChange={(shotgunGroups) => onChange({ shotgunGroups })}
                        showHash={false}
                    />
                </Grid>
            </SubGroup>

            <SubGroup icon={FilterFunnel01} title="Filters">
                <Grid cols={4}>
                    <LegacyMulti
                        label="Memberships"
                        tooltip={TIPS.memberships}
                        options={MEMBERSHIPS}
                        value={part.filters.memberships}
                        onChange={(memberships) => setFilters({ memberships })}
                    />
                    <LegacyMulti
                        label="Customer Types"
                        tooltip={TIPS.customerTypes}
                        options={CUSTOMER_TYPES}
                        value={part.filters.customerTypes}
                        onChange={(customerTypes) => setFilters({ customerTypes })}
                    />
                    <LegacyMulti
                        label="Transp. Types"
                        tooltip={TIPS.transportTypes}
                        options={TRANSPORT_TYPES}
                        value={part.filters.transportTypes}
                        onChange={(transportTypes) => setFilters({ transportTypes })}
                    />
                </Grid>
            </SubGroup>

            <SubGroup
                icon={CoinsStacked01}
                title="Sales Quotas"
                action={
                    <AriaButton
                        aria-label={`Add a sales quota to part ${n}`}
                        onPress={() => onChange({ salesQuotas: [...part.salesQuotas, { label: "", amount: 0 }] })}
                        className="flex cursor-pointer items-center rounded-full text-fg-brand-primary outline-focus-ring transition duration-100 ease-linear hover:text-fg-brand-secondary focus-visible:outline-2"
                    >
                        <PlusCircle className="size-5" aria-hidden="true" />
                    </AriaButton>
                }
            >
                {part.salesQuotas.length > 0 && (
                    <div className="flex flex-col gap-3">
                        {part.salesQuotas.map((quota, q) => (
                            <div key={q} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] items-end gap-4">
                                <LegacyText
                                    label="Quota"
                                    tooltip={TIPS.quotaLabel}
                                    value={quota.label}
                                    onChange={(label) => onChange({ salesQuotas: part.salesQuotas.map((item, i) => (i === q ? { ...item, label } : item)) })}
                                />
                                <LegacyNumber
                                    label="Amount"
                                    tooltip={TIPS.quotaAmount}
                                    value={quota.amount}
                                    onChange={(amount) =>
                                        onChange({ salesQuotas: part.salesQuotas.map((item, i) => (i === q ? { ...item, amount: amount ?? 0 } : item)) })
                                    }
                                />
                                <AriaButton
                                    aria-label="Delete sales quota"
                                    onPress={() => onChange({ salesQuotas: part.salesQuotas.filter((_, i) => i !== q) })}
                                    className={cx(
                                        "mb-2.5 flex cursor-pointer items-center rounded-md p-0.5 text-fg-error-secondary outline-focus-ring transition duration-100 ease-linear hover:text-fg-error-primary focus-visible:outline-2",
                                    )}
                                >
                                    <Trash01 className="size-4" aria-hidden="true" />
                                </AriaButton>
                            </div>
                        ))}
                    </div>
                )}
            </SubGroup>
        </Card>
    );
};
