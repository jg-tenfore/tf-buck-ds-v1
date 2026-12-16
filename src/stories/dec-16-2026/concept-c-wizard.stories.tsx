import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ConceptWizard } from "@/components/application/dec-16-2026/concept-wizard/concept-wizard";
import { MAIN_SCHEDULE_COPY, NEW_SCHEDULE } from "@/components/application/tee-schedules/data";

/**
 * Concept C: a step-by-step wizard for a new tee schedule. Beside every step, a live mock of Crane
 * shows what golfers will see. Focus a field and the matching part of the golfer's page lights up,
 * with one line on what the field does. "See it in Crane" opens real Crane screenshots to compare.
 *
 * The step stories open on "Main Tee Time Schedule (copy)", the schedule in the Dec 16 screenshots.
 */
const meta = {
    title: "Reviews/Dec 16 · Tee schedules/C · Wizard with golfer previews",
    id: "reviews-dec-16-tee-schedules-concept-c",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Step 1: name, courses, dates, days and the note golfers see. */
export const Basics: Story = {
    render: () => <ConceptWizard initialSchedule={MAIN_SCHEDULE_COPY} initialStep="basics" initialFocus={{ field: "notes" }} />,
};

/** Step 2: blocks of tee times. Type the first time, pick the gap, pick the last time from the list it makes. */
export const TeeTimes: Story = {
    name: "Tee times",
    render: () => <ConceptWizard initialSchedule={MAIN_SCHEDULE_COPY} initialStep="tee-times" />,
};

/** Step 3: holes, smallest group, memberships, kinds of golfers, carts and walking. */
export const WhoCanBook: Story = {
    name: "Who can book",
    render: () => <ConceptWizard initialSchedule={MAIN_SCHEDULE_COPY} initialStep="who-can-book" />,
};

/** Step 4: online all day, an open and close time, or staff only. */
export const OnlineBooking: Story = {
    name: "Online booking",
    render: () => <ConceptWizard initialSchedule={MAIN_SCHEDULE_COPY} initialStep="online" />,
};

/** Step 5: plain-language summary, every tee time, warnings and the collapsed staff-only settings. */
export const Review: Story = {
    render: () => <ConceptWizard initialSchedule={MAIN_SCHEDULE_COPY} initialStep="review" />,
};

/** A blank schedule on step 1. */
export const FromBlank: Story = {
    name: "From blank",
    render: () => <ConceptWizard initialSchedule={NEW_SCHEDULE} initialStep="basics" />,
};

/** The "See it in Crane" lightbox of real Crane screenshots, open on the tee-time list. */
export const CraneScreens: Story = {
    name: "See it in Crane",
    render: () => <ConceptWizard initialSchedule={MAIN_SCHEDULE_COPY} initialStep="tee-times" initialCraneOpen />,
};
