import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ConceptHoursScreen } from "@/components/application/dec-16-2026/concept-hours/concept-hours";
import { DAY_ORDER, fromSchedule } from "@/components/application/dec-16-2026/concept-hours/model";
import { SAMPLE_SPECIAL } from "@/components/application/dec-16-2026/concept-hours/special-dates";
import { MAIN_SCHEDULE_COPY, NEW_SCHEDULE } from "@/components/application/tee-schedules/data";

/**
 * **Concept B · like setting business hours.** Creating a tee schedule should feel like setting
 * opening hours for a business online.
 *
 * - **One row per weekday.** Turn a day on or off, type the first and last tee time, and set
 *   "every 10 min". Each day can have its own gap (8 minutes on Monday and Tuesday, 10 the rest).
 * - **"Add hours"** adds another block to a day, for a split day or twilight.
 * - **"Copy"** copies a day's hours to all days, weekdays or weekends.
 * - **Rules** for each block sit behind a small link, written as a sentence:
 *   "Anyone · 9 or 18 holes · 1+ players · books online".
 * - **Special dates** work like holiday hours: closed, special hours, or normal hours.
 * - **The summary** on the side says what the week makes, like "Mon, Tue: 6:00 AM – 6:17 PM ·
 *   70 tee times a day", and how Buck would save it.
 *
 * Under the hood it's today's model: each block is a part, and the days are the schedule's
 * weekdays. Days with different hours save as separate schedules (see `model.ts`).
 */
const meta = {
    title: "Reviews/Dec 16 · Tee schedules/B · Like business hours",
    id: "reviews-dec-16-tee-schedules-concept-b",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Main Tee Time Schedule (copy)'s three parts as the hours for every day, with Monday and
 * Tuesday 8 minutes apart (as on the Dec 15 call) and the other days 10 minutes apart.
 */
const week = () => fromSchedule(MAIN_SCHEDULE_COPY, { allDays: true, gapByDay: { Monday: 8, Tuesday: 8 } });

export const Week: Story = {
    render: () => <ConceptHoursScreen initial={week()} base={MAIN_SCHEDULE_COPY} />,
};

/** A blank schedule: every day open from 7:00 AM to 6:00 PM, 10 minutes apart, ready to change. */
export const New: Story = {
    render: () => <ConceptHoursScreen initial={fromSchedule(NEW_SCHEDULE, { allDays: true })} base={NEW_SCHEDULE} isNew />,
};

/** Thursday's morning hours with the rules open: who can book, holes, group size, carts, online. */
export const RulesOpen: Story = {
    name: "Rules open",
    render: () => <ConceptHoursScreen initial={week()} base={MAIN_SCHEDULE_COPY} initialRulesOpen="thu-0" />,
};

/** Christmas Eve with short hours, Christmas Day closed, and two extra days on normal hours. */
export const SpecialDates: Story = {
    name: "Special dates",
    render: () => {
        const draft = week();
        return (
            <ConceptHoursScreen
                initial={{ ...draft, special: SAMPLE_SPECIAL(draft.days[DAY_ORDER.indexOf("Thursday")].blocks[0]) }}
                base={MAIN_SCHEDULE_COPY}
            />
        );
    },
};
