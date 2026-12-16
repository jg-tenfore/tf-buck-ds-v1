import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ConceptWizard } from "@/components/application/dec-16-2026/concept-wizard/concept-wizard";
import { EXAMPLE, parseHours } from "@/components/application/dec-16-2026/concept-wizard/parse-hours";
import { applyParsed } from "@/components/application/dec-16-2026/concept-wizard/tee-time-actions";
import type { TeeSchedule } from "@/components/application/tee-schedules/data";
import { MAIN_SCHEDULE_COPY, NEW_SCHEDULE, WEEKDAYS } from "@/components/application/tee-schedules/data";

/**
 * Concept C: a step-by-step wizard for a new tee schedule. Beside every step, a live mock of Crane
 * shows what golfers will see. Focus a field and the matching part of the golfer's page lights up,
 * with one line on what the field does. "See it in Crane" opens real Crane screenshots to compare.
 *
 * The Tee times step works like setting opening hours: describe them in plain words (read locally,
 * no AI), pick a status, then check one row per day. Days with the same hours save as one schedule.
 *
 * The step stories open on "Main Tee Time Schedule (copy)", the schedule in the Dec 16 screenshots,
 * run every day through the winter.
 */
const meta = {
    title: "Reviews/Dec 16 · Tee schedules/C · Wizard with golfer previews",
    id: "reviews-dec-16-tee-schedules-concept-c",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const MAIN_WEEKLY: TeeSchedule = { ...MAIN_SCHEDULE_COPY, weekdays: [...WEEKDAYS], endDate: "Mar 31, 2027" };

/** Step 1: name, club, courses, dates, days and the note golfers see. */
export const Basics: Story = {
    render: () => <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="basics" initialFocus={{ field: "notes" }} />,
};

/** Step 2: describe the tee times, pick a status, and check one row per day. */
export const TeeTimes: Story = {
    name: "Tee times",
    render: () => <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="tee-times" />,
};

/** "Describe your tee times" filled in with the example, and the day rows it made. */
export const DescribeHours: Story = {
    name: "Describe your tee times",
    render: () => (
        <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="tee-times" setup={(s) => applyParsed({ ...s, describe: EXAMPLE }, parseHours(EXAMPLE))} />
    ),
};

/** Temporarily closed for frost: golfers see "Closed until …" and the reason. */
export const TemporarilyClosed: Story = {
    name: "Temporarily closed",
    render: () => (
        <ConceptWizard
            initialSchedule={MAIN_WEEKLY}
            initialStep="tee-times"
            setup={(s) => ({ ...s, status: "temp-closed", closure: { reopen: "Dec 19, 2026", reason: "Frost on the greens. We'll open once it thaws." } })}
        />
    ),
};

/** Closed for the season, with the reopen date. */
export const ClosedForSeason: Story = {
    name: "Closed for the season",
    render: () => (
        <ConceptWizard
            initialSchedule={MAIN_WEEKLY}
            initialStep="tee-times"
            setup={(s) => ({ ...s, status: "season-closed", closure: { reopen: "Mar 15, 2027", reason: "" } })}
        />
    ),
};

/** Step 3: holes, smallest group, memberships, kinds of golfers, carts and walking. */
export const WhoCanBook: Story = {
    name: "Who can book",
    render: () => <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="who-can-book" />,
};

/** Step 4: online all day, an open and close time, or staff only. */
export const OnlineBooking: Story = {
    name: "Online booking",
    render: () => <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="online" />,
};

/** Step 5: plain-language summary, how it saves, every tee time, warnings and the staff-only settings. */
export const Review: Story = {
    render: () => <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="review" />,
};

/** A blank schedule on step 1. Every day starts closed until you pick days or describe the hours. */
export const FromBlank: Story = {
    name: "From blank",
    render: () => <ConceptWizard initialSchedule={NEW_SCHEDULE} initialStep="basics" />,
};

/** The "See it in Crane" lightbox of real Crane screenshots, open on the tee-time list. */
export const CraneScreens: Story = {
    name: "See it in Crane",
    render: () => <ConceptWizard initialSchedule={MAIN_WEEKLY} initialStep="tee-times" initialCraneOpen />,
};
