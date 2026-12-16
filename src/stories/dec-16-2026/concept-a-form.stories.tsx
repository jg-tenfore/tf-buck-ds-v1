import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fireEvent, waitFor, within } from "storybook/test";
import { ConceptFormScreen } from "@/components/application/dec-16-2026/concept-form/concept-form";
import { MAIN_SCHEDULE_COPY, NEW_SCHEDULE } from "@/components/application/tee-schedules/data";

/**
 * **Concept A · the same form, cleaned up.** The smallest change engineering could ship soon.
 *
 * Same page and the same two columns (schedule on the left, parts on the right), on the same
 * model. What changes:
 *
 * - **Times are typed, with no dropdown.** "630p" or "6:30p" becomes 6:30 PM. Odd times like
 *   6:51 are as easy as 6:00. A bad time is flagged under the field.
 * - **The gap reads "10 min"**, with − and +, instead of "00:10:00".
 * - **"Stop" becomes "Last tee time"**, picked from the times the gap makes, so nobody types
 *   10:41 to get 10:40. "Stop at sunset" and "Stop after a number of tee times" are choices too.
 * - **Every part shows its tee times as you type**, with the count, and flags a time that two
 *   parts both make.
 * - **Rarely used settings fold away** under "More settings": sunrise and sunset, old split-tee
 *   settings, auto blocks and sales quotas.
 */
const meta = {
    title: "Reviews/Dec 16 · Tee schedules/A · Same form, cleaned up",
    id: "reviews-dec-16-tee-schedules-concept-a",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Main Tee Time Schedule (copy), as it is in Buck today: three parts, 10 minutes apart. */
export const Schedule: Story = {
    render: () => <ConceptFormScreen initial={MAIN_SCHEDULE_COPY} />,
};

/** A blank schedule. */
export const New: Story = {
    render: () => <ConceptFormScreen initial={NEW_SCHEDULE} isNew />,
};

/** "6:75" typed into Part 1's first tee time: the field turns red and says what it wants. */
export const BadTimeTyped: Story = {
    name: "Bad time typed",
    render: () => <ConceptFormScreen initial={MAIN_SCHEDULE_COPY} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [input] = await canvas.findAllByLabelText(/First tee time/);
        input.focus();
        fireEvent.change(input, { target: { value: "6:75" } });
        await waitFor(() => expect(input).toHaveValue("6:75"));
        await new Promise((r) => setTimeout(r, 50));
        // Enter checks the time, the same as leaving the field.
        fireEvent.keyDown(input, { key: "Enter" });
        await waitFor(() => expect(canvas.getByText("Enter a time like 9:30 AM")).toBeInTheDocument());
    },
};
