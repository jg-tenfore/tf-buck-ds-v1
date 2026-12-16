import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppShell } from "@/components/application/app-navigation/app-shell";
import { MAIN_SCHEDULE_COPY } from "@/components/application/tee-schedules/data";
import { LegacyScheduleEditor } from "@/components/application/tee-schedules/legacy-editor";

/**
 * Today's Tee Schedules editor in Buck, ported as-is so the Dec 16 concepts have a "before" to
 * compare against. Same component and data as Golf › Create New Schedule.
 */
const meta = {
    title: "Reviews/Dec 16 · Tee schedules/Today's editor",
    id: "reviews-dec-16-tee-schedules-todays-editor",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Original: Story = {
    name: "Original (as in Buck today)",
    render: () => (
        <AppShell activeUrl="/golf/tee-sheet/schedules">
            <LegacyScheduleEditor schedule={MAIN_SCHEDULE_COPY} />
        </AppShell>
    ),
};

/** Scrolled to Part 2, so Parts 2 and 3 (with their Auto Blocks) are in view. */
export const ThreeParts: Story = {
    name: "Three parts",
    render: () => (
        <AppShell activeUrl="/golf/tee-sheet/schedules">
            <LegacyScheduleEditor schedule={MAIN_SCHEDULE_COPY} scrollToPart={2} />
        </AppShell>
    ),
};
