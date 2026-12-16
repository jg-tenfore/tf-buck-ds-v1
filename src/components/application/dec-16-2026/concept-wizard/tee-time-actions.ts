/**
 * Pure changes to the wizard state for the Tee times step. Each takes the state and returns the next
 * one; the wizard runs `normalize` after every change, so derived bits never go stale.
 */
import type { ParseResult } from "./parse-hours";
import type { WizardState } from "./state";
import type { DayBlock, DayHours, ScheduleStatus } from "./week";
import { changeBlock, newBlockFor, withSlots } from "./week";

const setDay = (s: WizardState, d: number, day: DayHours): WizardState => ({ ...s, week: s.week.map((x, i) => (i === d ? day : x)) });

/** Blocks for a day that's opening: its own, else the first open day's, else 7:00 AM to 6:00 PM. */
const blocksForOpening = (s: WizardState, d: number): DayBlock[] => {
    if (s.week[d].blocks.length) return s.week[d].blocks;
    const donor = s.week.find((x) => !x.closed && x.blocks.length);
    return donor ? donor.blocks.map((b) => ({ ...b })) : [newBlockFor({ closed: false, blocks: [] })];
};

export const setDayClosed = (s: WizardState, d: number, closed: boolean): WizardState =>
    setDay(s, d, closed ? { ...s.week[d], closed: true } : { closed: false, blocks: blocksForOpening(s, d) });

/** Opens exactly these days and closes the rest. */
export const setDaysOpen = (s: WizardState, days: number[]): WizardState => s.week.reduce((acc, _, d) => setDayClosed(acc, d, !days.includes(d)), s);

export const setBlock = (s: WizardState, d: number, k: number, next: Partial<DayBlock>): WizardState =>
    setDay(s, d, { ...s.week[d], blocks: s.week[d].blocks.map((b, j) => (j === k ? changeBlock(b, next) : b)) });

export const addBlock = (s: WizardState, d: number): WizardState => setDay(s, d, { ...s.week[d], blocks: [...s.week[d].blocks, newBlockFor(s.week[d])] });

export const removeBlock = (s: WizardState, d: number, k: number): WizardState => {
    const blocks = s.week[d].blocks.filter((_, j) => j !== k);
    return setDay(s, d, { closed: blocks.length === 0, blocks });
};

export const copyDay = (s: WizardState, from: number, to: number[]): WizardState => ({
    ...s,
    week: s.week.map((x, i) => (to.includes(i) && i !== from ? { closed: s.week[from].closed, blocks: s.week[from].blocks.map((b) => ({ ...b })) } : x)),
});

export const applyParsed = (s: WizardState, result: ParseResult): WizardState => {
    if (result.empty) return { ...s, parsed: result };
    const schedule = withSlots(s.schedule, result.week);
    const parts = schedule.parts.map((p, k) => (result.names[k] && !p.description.trim() ? { ...p, description: result.names[k] } : p));
    return { ...s, parsed: result, week: result.week, status: "open", schedule: { ...schedule, parts } };
};

export const setStatus = (s: WizardState, status: ScheduleStatus): WizardState => ({ ...s, status });
