import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ListFollowsGap, OldArrowPicker, ParseTable, RangeInOneBox, TodaysPicker, TypedOnly } from "@/components/application/dec-16-2026/time-field/demos";
import { TimeFieldDoc } from "@/components/application/dec-16-2026/time-field/time-field-doc";

/**
 * Dec 16 · the time field on its own: today's picker, the old arrow picker, what came up on the
 * Dec 15 call with Weston, and the options. The Overview is the write-up; the other stories are
 * the same demos, one per page.
 */
const meta = {
    title: "Reviews/Dec 16 · Tee schedules/Time field",
    id: "reviews-dec-16-tee-schedules-time-field",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const Pad = ({ children }: { children: React.ReactNode }) => <div className="min-h-[520px] p-10">{children}</div>;

export const Overview: Story = { name: "Overview", render: () => <TimeFieldDoc /> };

export const OldPicker: Story = {
    name: "Before · arrow picker",
    render: () => (
        <Pad>
            <OldArrowPicker />
        </Pad>
    ),
};

export const Today: Story = {
    name: "Today · type or pick every 15 min",
    render: () => (
        <Pad>
            <TodaysPicker />
        </Pad>
    ),
};

export const OptionA: Story = {
    name: "A · Type it, no list",
    render: () => (
        <Pad>
            <TypedOnly />
        </Pad>
    ),
};

export const OptionB: Story = {
    name: "B · Last tee time from the gap",
    render: () => (
        <Pad>
            <ListFollowsGap />
        </Pad>
    ),
};

export const OptionC: Story = {
    name: "C · Start and stop in one box",
    render: () => (
        <Pad>
            <RangeInOneBox />
        </Pad>
    ),
};

export const TypingRules: Story = {
    name: "Typing rules",
    render: () => (
        <Pad>
            <div className="max-w-2xl">
                <ParseTable />
            </div>
        </Pad>
    ),
};
