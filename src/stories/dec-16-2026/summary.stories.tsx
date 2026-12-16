import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Dec16Summary } from "@/components/application/dec-16-2026/summary";

const meta = {
    title: "Reviews/Dec 16 · Tee schedules/Summary",
    id: "reviews-dec-16-tee-schedules-summary",
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = { name: "Overview", render: () => <Dec16Summary /> };
