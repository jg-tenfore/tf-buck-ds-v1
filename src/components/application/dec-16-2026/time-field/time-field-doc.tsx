import type { ReactNode } from "react";
import { ArrowUpRight } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { ListFollowsGap, OldArrowPicker, ParseTable, RangeInOneBox, TodaysPicker, TypedOnly } from "./demos";

const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-primary">{children}</strong>;

const StoryLink = ({ id, children }: { id: string; children: ReactNode }) => (
    <a
        href={`./?path=/story/${id}`}
        target="_top"
        className="inline-flex items-center gap-1 font-medium text-brand-secondary hover:text-brand-secondary_hover hover:underline"
    >
        {children}
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
    </a>
);

const Section = ({ n, title, children }: { n?: string; title: string; children: ReactNode }) => (
    <section className="flex flex-col gap-3">
        <h2 className="flex items-baseline gap-2 text-lg font-semibold text-primary">
            {n && <span className="text-sm font-semibold text-brand-secondary">{n}</span>}
            {title}
        </h2>
        <div className="flex flex-col gap-3 text-sm leading-relaxed text-secondary">{children}</div>
    </section>
);

/** A live demo in a quiet frame, with a caption. */
const Demo = ({ caption, children, className }: { caption: ReactNode; children: ReactNode; className?: string }) => (
    <figure className="flex flex-col gap-2">
        <div className={cx("flex min-h-24 items-start rounded-xl bg-secondary p-5 ring-1 ring-secondary", className)}>{children}</div>
        <figcaption className="text-xs text-tertiary">{caption}</figcaption>
    </figure>
);

const Option = ({
    title,
    verdict,
    tone,
    pros,
    cons,
    children,
}: {
    title: string;
    verdict: string;
    tone: "brand" | "gray";
    pros: string[];
    cons: string[];
    children: ReactNode;
}) => (
    <div className="flex flex-col gap-4 rounded-2xl p-5 ring-1 ring-secondary">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-md font-semibold text-primary">{title}</h3>
            <span
                className={cx(
                    "rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                    tone === "brand" ? "bg-brand-primary_alt text-brand-secondary ring-brand" : "bg-secondary text-tertiary ring-secondary",
                )}
            >
                {verdict}
            </span>
        </div>
        {children}
        <div className="grid gap-4 sm:grid-cols-2">
            <div>
                <p className="text-xs font-semibold text-success-primary">Good</p>
                <ul className="mt-1 list-disc pl-4 text-xs text-tertiary">
                    {pros.map((p) => (
                        <li key={p}>{p}</li>
                    ))}
                </ul>
            </div>
            <div>
                <p className="text-xs font-semibold text-error-primary">Watch out</p>
                <ul className="mt-1 list-disc pl-4 text-xs text-tertiary">
                    {cons.map((c) => (
                        <li key={c}>{c}</li>
                    ))}
                </ul>
            </div>
        </div>
    </div>
);

const PROBLEMS: [string, string][] = [
    [
        "Clicking to a time",
        "The old picker only had arrows and started at the time it is now. Getting to 4:20 took about 30 clicks. This is what the course asked to fix.",
    ],
    [
        "A list that doesn't fit",
        "Today's list steps every 15 minutes. Tee times run every 8, 9 or 10 minutes, and part 2 rarely starts on the hour, so most times aren't in the list.",
    ],
    ["Nobody knew you could type", "Typing is the real fix, but the field looks like a dropdown. Weston didn't know he could type into it until he tried."],
    ["AM or PM", "Odd times like 4:56 and 6:51 are normal. With no AM/PM typed, the field has to guess well, and say what it guessed."],
    ["The gap can't be read", "“00:10:00” could be 10 seconds. It's 10 minutes. The gap changes by day and there's no course-wide setting to default it."],
    [
        "Stop isn't the last tee time",
        "Times run from the start, adding the gap, while they're at or before the stop. So staff type 10:41 to land a last tee time of 10:40.",
    ],
];

/** Dec 16: the time field on its own. What it is, what came up on Dec 15, and the options. */
export function TimeFieldDoc() {
    return (
        <div className="min-h-screen bg-secondary px-8 py-10">
            <article className="mx-auto flex max-w-4xl flex-col gap-10 rounded-2xl bg-primary p-8 shadow-xs ring-1 ring-secondary">
                <header className="flex flex-col gap-2 border-b border-secondary pb-6">
                    <span className="text-xs font-semibold tracking-wider text-brand-secondary uppercase">
                        Dec 16, 2026 · Tee schedules · from the Dec 15 call with Weston
                    </span>
                    <h1 className="text-display-xs font-semibold text-primary">The time field</h1>
                    <p className="text-sm text-tertiary">
                        Just the component staff use to enter a time in a tee schedule: start, stop, online open and close, and the hard start and stop of a
                        split tee. Every part has four or five of them, so how fast and clear this one field is sets how the whole editor feels. Every example
                        below is live: click and type.
                    </p>
                </header>

                <Section n="1" title="How it works today">
                    <div className="grid gap-5 md:grid-cols-2">
                        <Demo caption="Before: the arrow picker. It opens on the time it is now (9:12 AM here). Try getting to 4:20 PM and count the clicks.">
                            <OldArrowPicker />
                        </Demo>
                        <Demo caption="Now in production: type a time, or pick from a list every 15 minutes. Built from Justin's design. The list is what the call was about.">
                            <TodaysPicker />
                        </Demo>
                    </div>
                </Section>

                <Section n="2" title="What came up on the call">
                    <ul className="list-disc pl-5">
                        <li>
                            <B>Typing is the fix.</B> Weston: the new field is better because you can type. The arrows made 4:20 take about 30 clicks, and
                            that's what the course asked to change.
                        </li>
                        <li>
                            <B>The dropdown doesn't earn its place.</B> A 5-minute list is too much to scroll, and a 15-minute list misses most tee times (8, 9
                            and 10-minute gaps, and part 2 starting wherever part 1 ended). Weston: “do we just let them type it and not even have a dropdown?”
                        </li>
                        <li>
                            <B>Make it smart.</B> Type 6:30 PM with no colon and it should recognise it. Anything that isn't a time gets flagged instead of
                            saved.
                        </li>
                        <li>
                            <B>The list could follow the gap</B>, but there's no course-wide gap to follow: it changes by day (8 on Monday and Tuesday, 10 the
                            rest).
                        </li>
                        <li>
                            <B>Weston's idea:</B> one box where you type the start and stop, and AM or PM. <B>Justin's idea:</B> describe the hours in words and
                            let the form fill itself in, like setting opening hours online.
                        </li>
                        <li>
                            <B>Next step agreed:</B> Justin mocks up the cleanup and the options. This page.
                        </li>
                    </ul>
                </Section>

                <Section n="3" title="The problems to solve">
                    <ol className="grid gap-3 md:grid-cols-2">
                        {PROBLEMS.map(([title, body], i) => (
                            <li key={title} className="flex gap-3 rounded-xl p-4 ring-1 ring-secondary">
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary">
                                    {i + 1}
                                </span>
                                <span>
                                    <span className="block font-semibold text-primary">{title}</span>
                                    <span className="text-xs text-tertiary">{body}</span>
                                </span>
                            </li>
                        ))}
                    </ol>
                </Section>

                <Section n="4" title="The options">
                    <Option
                        title="A · Type it, no list"
                        verdict="Recommended for every time field"
                        tone="brand"
                        pros={[
                            "Fastest for any time, odd or round",
                            "Nothing to scroll, nothing that doesn't fit the gap",
                            "Placeholder and hint show that typing is the way in",
                            "Same component as today, with the list turned off",
                        ]}
                        cons={["Needs good guessing when AM/PM is left off (see the rules below)", "No list to browse for people who like to click"]}
                    >
                        <Demo caption="Type 630p, 452a, 1830 or noon, then press Enter or Tab. Click AM or PM in the field to flip it. Type 6:75 to see it flagged.">
                            <TypedOnly />
                        </Demo>
                    </Option>

                    <Option
                        title="B · Last tee time from the gap"
                        verdict="Recommended for the stop"
                        tone="brand"
                        pros={[
                            "Fixes the 10:41 trick: you pick the last tee time itself",
                            "The list is short and every option is a real tee time",
                            "Shows how many tee times the part makes",
                        ]}
                        cons={["The generator has to treat the stop as “last tee time” (it already keeps times at or before the stop, so 10:40 works as is)"]}
                    >
                        <Demo caption="Type the first tee time, change the gap, then open Last tee time: the list steps by the gap from the first time.">
                            <ListFollowsGap />
                        </Demo>
                    </Option>

                    <Option
                        title="C · Start and stop in one box"
                        verdict="Worth testing"
                        tone="gray"
                        pros={[
                            "Weston's idea: one place to type a whole part",
                            "Fast for people who know their hours",
                            "Reads the way staff say it: “6:30 to 10:40, every 10”",
                        ]}
                        cons={[
                            "Harder to fix one end without retyping",
                            "Needs a clear read-back so mistakes are seen",
                            "Less obvious for new staff than two fields",
                        ]}
                    >
                        <Demo caption="Try “7a-2p every 8”, “630a - 1041”, or something wrong like “9a – 7a” or “6:75 – 9”. Note “7 to 6” works: 6 lands after 7, so it reads as 6:00 PM.">
                            <RangeInOneBox />
                        </Demo>
                    </Option>

                    <Option
                        title="D · Describe the hours"
                        verdict="Built in Concept C"
                        tone="gray"
                        pros={["Justin's idea: one sentence fills every day", "Great for setting up a new season", "Rows stay editable after"]}
                        cons={["A starting point, not the everyday edit", "Has to say what it understood and what it couldn't read"]}
                    >
                        <p>
                            “Mon–Fri 6:30am–6pm every 10 min, weekends 6am–7pm every 8 min, twilight from 3pm” fills the week.{" "}
                            <StoryLink id="reviews-dec-16-tee-schedules-concept-c--describe-hours">Open it in Concept C</StoryLink>
                        </p>
                    </Option>
                </Section>

                <Section n="5" title="Typing rules">
                    <p>
                        How a typed time is read. With no AM/PM, <B>5–11 means morning</B> and <B>12–4 means afternoon</B>, because that's how a tee sheet runs.
                        A <B>stop</B> with no AM/PM lands after its start, so 6:30 – 2 means 2:00 PM. The field always shows what it decided (“6:30 AM”), and AM
                        or PM can be flipped in one click.
                    </p>
                    <div className="rounded-xl p-4 ring-1 ring-secondary">
                        <ParseTable />
                    </div>
                </Section>

                <Section n="6" title="The gap">
                    <p>
                        Show it as <B>10 min</B> with − and +, never “00:10:00”. Seconds never matter for tee times, and hours almost never do. Concepts A and C
                        both do this. <StoryLink id="reviews-dec-16-tee-schedules-concept-a--schedule">See it in Concept A</StoryLink>
                    </p>
                </Section>

                <Section n="7" title="Recommendation for engineering">
                    <ul className="list-disc pl-5">
                        <li>
                            Keep today's component and <B>turn the list off</B> on every time field (A). Placeholder “e.g. 6:30 AM” and a one-line hint.
                        </li>
                        <li>
                            Read typed times by the rules above: no colon needed, 24-hour works, AM/PM optional with the 5–11 / 12–4 guess, and a stop always
                            after its start. Flag anything else in red and don't save it.
                        </li>
                        <li>New fields start empty, not at the time it is now.</li>
                        <li>
                            Rename Stop to <B>Last tee time</B> and pick it from the times the gap makes (B). Show the count under it.
                        </li>
                        <li>Gap in minutes with − and + (section 6).</li>
                        <li>Later, test the one-box range (C) and the describe-it box (D) with a couple of courses.</li>
                    </ul>
                </Section>

                <Section n="8" title="Questions for Weston">
                    <ul className="list-disc pl-5">
                        <li>Does any course start tee times before 5 AM or run them after 11 PM, where the AM/PM guess would be wrong?</li>
                        <li>Can the generator take the last tee time as the stop as-is (it keeps times at or before the stop), or does it need a change?</li>
                        <li>Do the online open and close fields need the same field, or are they really dates and times?</li>
                        <li>Is a course-wide default gap worth adding, so new parts start filled in?</li>
                    </ul>
                </Section>
            </article>
        </div>
    );
}
