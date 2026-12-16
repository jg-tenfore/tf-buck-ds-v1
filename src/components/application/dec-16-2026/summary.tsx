import type { ReactNode } from "react";
import { ArrowUpRight } from "@untitledui/icons";
import { MAIN_SCHEDULE_COPY, gapLabel, lastTeeTime, teeTimes } from "@/components/application/tee-schedules/data";
import { formatTime } from "@/components/application/time-picker/time-picker";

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

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="flex flex-col gap-2">
        <h2 className="text-md font-semibold text-primary">{title}</h2>
        <div className="flex flex-col gap-2 text-sm leading-relaxed text-secondary">{children}</div>
    </section>
);

const Links = ({ links }: { links: [string, string][] }) => (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
        {links.map(([id, label]) => (
            <StoryLink key={id} id={id}>
                {label}
            </StoryLink>
        ))}
    </div>
);

const R = "reviews-dec-16-tee-schedules-";

const CONCEPTS: { title: string; body: ReactNode; links: [string, string][] }[] = [
    {
        title: "The time field, on its own",
        body: "Just the component from the call: the old arrow picker, today's type-or-pick-every-15-minutes field, the six problems, four options (type it with no list, last tee time from the gap, start and stop in one box, describe the hours), the typing rules and what to tell engineering. Every example is live.",
        links: [
            [`${R}time-field--overview`, "Open the write-up"],
            [`${R}time-field--option-a`, "Type it, no list"],
        ],
    },
    {
        title: "Today's editor (the original)",
        body: "Buck's Tee Schedules editor as it is now, rebuilt in the design system so the concepts can be compared with it. It's also under Full application › Golf › Create New Schedule.",
        links: [
            [`${R}todays-editor--original`, "Open the original"],
            ["app-screens-golf--create-new-schedule", "In the full app"],
        ],
    },
    {
        title: "A · Same form, cleaned up",
        body: (
            <>
                The smallest change. Same two-column page, but times are typed with no dropdown, the gap reads <B>10 min</B>, <B>Stop</B> becomes{" "}
                <B>Last tee time</B> picked from the times the gap makes, each part shows its tee times as you type, and rarely used settings fold away.
            </>
        ),
        links: [
            [`${R}concept-a--schedule`, "Open A"],
            [`${R}concept-a--bad-time-typed`, "A bad time typed"],
        ],
    },
    {
        title: "B · Like business hours",
        body: "One screen, set up the way you set opening hours for a business online: a row per weekday with first and last tee time and how far apart, “Add hours” for a split day, copy to other days, and special dates like holiday hours. Rules (who can book, holes, players, online) sit behind a small link on each block.",
        links: [
            [`${R}concept-b--week`, "Open B"],
            [`${R}concept-b--rules-open`, "A block's rules"],
            [`${R}concept-b--special-dates`, "Special dates"],
        ],
    },
    {
        title: "C · Wizard with golfer previews",
        body: "Five short steps (Basics, Tee times, Who can book, Online booking, Review). Next to every step a phone shows what golfers will see in Crane, and focusing a field highlights the part of the screen it changes. Staff-only settings wait on the Review step under Advanced.",
        links: [
            [`${R}concept-c--basics`, "Open C"],
            [`${R}concept-c--tee-times`, "Tee times step"],
            [`${R}concept-c--crane-screens`, "Real Crane screens"],
        ],
    },
];

/** Dec 16, 2026: Create a tee schedule, today's editor and three ways to make it simpler. */
export function Dec16Summary() {
    const part1 = MAIN_SCHEDULE_COPY.parts[0];
    const example = { start: 7 * 60 + 30, gap: 10, stop: 10 * 60 + 41, atTeeTimeNumber: null };
    return (
        <div className="min-h-screen bg-secondary px-8 py-10">
            <article className="mx-auto flex max-w-3xl flex-col gap-8 rounded-2xl bg-primary p-8 shadow-xs ring-1 ring-secondary">
                <header className="flex flex-col gap-2 border-b border-secondary pb-6">
                    <span className="text-xs font-semibold tracking-wider text-brand-secondary uppercase">Dec 16, 2026 · from the Dec 15 call with Weston</span>
                    <h1 className="text-display-xs font-semibold text-primary">Creating a tee schedule</h1>
                    <p className="text-sm text-tertiary">
                        A tee schedule is the template the daily tee sheet is built from: which days, which courses, the first and last tee time, and how far
                        apart they are. Today it's one long form. Here is that form, plus three ways to make it simpler.
                    </p>
                </header>

                <Block title="What came up on the call">
                    <ul className="list-disc pl-5">
                        <li>
                            <B>Drop the time dropdown.</B> A list every 15 minutes doesn't fit 8, 9 or 10-minute tee times, and nobody wants to scroll every 5
                            minutes. Typing is what matters: <B>630p</B> becomes <B>6:30 PM</B>, and anything that isn't a time is flagged.
                        </li>
                        <li>
                            <B>The gap can't be read.</B> “00:10:00” could be seconds. It's {gapLabel(part1.gap)}. The gap can change by day (8 minutes on
                            Mondays, 10 on other days) and there's no course-wide setting.
                        </li>
                        <li>
                            <B>Stop time is a trick.</B> The tee sheet starts at the start time and keeps adding the gap while the time is at or before the
                            stop. So a {formatTime(example.start)} start, {example.gap}-minute gap and {formatTime(example.stop)} stop ends on{" "}
                            <B>{formatTime(lastTeeTime(example))}</B> ({teeTimes(example).length} tee times). Staff type an odd stop time to land the last tee
                            time they want.
                        </li>
                    </ul>
                </Block>

                <Block title="What's here">
                    <div className="flex flex-col gap-3">
                        {CONCEPTS.map((c) => (
                            <div key={c.title} className="rounded-xl p-4 ring-1 ring-secondary">
                                <p className="font-semibold text-primary">{c.title}</p>
                                <p className="mt-1 text-xs leading-relaxed text-tertiary">{c.body}</p>
                                <div className="mt-2">
                                    <Links links={c.links} />
                                </div>
                            </div>
                        ))}
                    </div>
                </Block>

                <Block title="Recommendation">
                    <p>
                        Ship <B>A</B> first: it fixes the three things from the call without changing how the page works. Then move to <B>B</B> as the way to
                        set up a schedule, with <B>C</B>'s golfer preview and one-line help built into it. B matches how courses think about their week
                        (“Mon–Thu, first tee 6:00, every 10 minutes”), and the preview answers “what does this field do?” without a help page.
                    </p>
                </Block>

                <Block title="Still open">
                    <ul className="list-disc pl-5">
                        <li>“Last tee time” instead of “Stop”: can the generator stop on the last tee time, so nobody types 10:41 again?</li>
                        <li>Different hours per weekday (B): one schedule with a row per day, or one schedule per group of days under the hood?</li>
                        <li>Should a course set a default gap (with a per-day override), so new schedules start filled in?</li>
                        <li>Which legacy settings (split tee, hard start/stop 2, sunrise offsets) are still used, and can any be retired?</li>
                    </ul>
                </Block>
            </article>
        </div>
    );
}
