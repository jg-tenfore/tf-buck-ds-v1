"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle } from "@untitledui/icons";
import { Button as AriaButton } from "react-aria-components";
import { AppShell } from "@/components/application/app-navigation/app-shell";
import { PageHeader } from "@/components/application/screen-kit";
import type { TeeSchedule } from "@/components/application/tee-schedules/data";
import { Button } from "@/components/base/buttons/button";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { CraneScreensLightbox, firstScreenFor } from "./crane-screens";
import { FocusContext } from "./field";
import { GolferPreview } from "./golfer-preview";
import type { FocusKey, StepId } from "./model";
import { STEPS, blockTimes, checks, weekdaysLabel } from "./model";
import { StepBasics } from "./step-basics";
import { StepOnline } from "./step-online";
import { StepReview } from "./step-review";
import { StepTeeTimes } from "./step-tee-times";
import { StepWhoCanBook } from "./step-who-can-book";

/** Clickable stepper: every step can be opened at any time. */
const Stepper = ({ step, visited, onStep }: { step: StepId; visited: Set<StepId>; onStep: (s: StepId) => void }) => {
    const current = STEPS.findIndex((s) => s.id === step);
    return (
        <nav aria-label="Steps" className="border-b border-secondary bg-primary px-6 py-4 lg:px-8">
            <ol className="flex items-center gap-2">
                {STEPS.map((s, i) => {
                    const isCurrent = i === current;
                    const isDone = !isCurrent && visited.has(s.id) && i < current;
                    return (
                        <li key={s.id} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
                            <AriaButton
                                data-step={s.id}
                                aria-current={isCurrent ? "step" : undefined}
                                onPress={() => onStep(s.id)}
                                className="group flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg p-1 pr-2 text-left outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2"
                            >
                                <span
                                    className={cx(
                                        "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                                        isCurrent && "bg-brand-primary text-brand-secondary ring-2 ring-brand ring-inset",
                                        isDone && "bg-brand-solid text-white",
                                        !isCurrent && !isDone && "bg-primary text-quaternary ring-1 ring-secondary ring-inset",
                                    )}
                                >
                                    {isDone ? <Check aria-hidden="true" className="size-4" /> : i + 1}
                                </span>
                                <span className="hidden min-w-0 flex-col xl:flex">
                                    <span className={cx("truncate text-sm font-semibold", isCurrent ? "text-brand-secondary" : "text-secondary")}>
                                        {s.title}
                                    </span>
                                    <span className="truncate text-xs text-tertiary">{s.description}</span>
                                </span>
                                <span className={cx("text-sm font-semibold xl:hidden", isCurrent ? "text-brand-secondary" : "text-secondary")}>{s.title}</span>
                            </AriaButton>
                            {i < STEPS.length - 1 && (
                                <span className={cx("h-0.5 min-w-4 flex-1 rounded-full", i < current ? "bg-brand-solid" : "bg-border-secondary")} />
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export interface ConceptWizardProps {
    /** The schedule the wizard starts with (a copy is edited). */
    initialSchedule: TeeSchedule;
    /** @default "basics" */
    initialStep?: StepId;
    /** Opens with the "See it in Crane" lightbox showing. */
    initialCraneOpen?: boolean;
    /** Opens with a field already focused (for stories): lights up its spot in the preview. */
    initialFocus?: FocusKey | null;
}

/**
 * Concept C: a step-by-step wizard for a new tee schedule, with a live "What golfers see" mock of
 * Crane beside every step. Each field carries one line of context and lights up the part of the
 * golfer's page it changes.
 */
export const ConceptWizard = ({ initialSchedule, initialStep = "basics", initialCraneOpen = false, initialFocus = null }: ConceptWizardProps) => {
    const [schedule, setSchedule] = useState<TeeSchedule>(() => structuredClone(initialSchedule));
    const [step, setStep] = useState<StepId>(initialStep);
    const [visited, setVisited] = useState<Set<StepId>>(() => new Set(STEPS.slice(0, STEPS.findIndex((s) => s.id === initialStep) + 1).map((s) => s.id)));
    const [focus, setFocus] = useState<FocusKey | null>(initialFocus);
    const [activeBlock, setActiveBlock] = useState(0);
    const [craneOpen, setCraneOpen] = useState(initialCraneOpen);
    const [created, setCreated] = useState(false);

    const index = STEPS.findIndex((s) => s.id === step);
    const errors = checks(schedule).filter((c) => c.tone === "error");
    const update = (next: Partial<TeeSchedule>) => setSchedule((s) => ({ ...s, ...next }));

    const goTo = (next: StepId) => {
        setStep(next);
        setFocus(null);
        setVisited((v) => new Set(v).add(next));
        document.querySelector("[data-wizard-top]")?.scrollIntoView({ block: "start" });
    };

    if (created) {
        const total = schedule.parts.reduce((n, p) => n + blockTimes(p).length, 0);
        return (
            <AppShell activeUrl="/golf/tee-sheet/schedules">
                <PageHeader title="New tee schedule" />
                <div className="flex justify-center p-8">
                    <div
                        data-created
                        className="flex w-full max-w-lg flex-col items-center gap-4 rounded-2xl bg-primary p-8 text-center shadow-xs ring-1 ring-secondary"
                    >
                        <FeaturedIcon icon={CheckCircle} color="success" theme="light" size="lg" />
                        <div className="flex flex-col gap-1">
                            <h2 className="text-lg font-semibold text-primary">Tee schedule created</h2>
                            <p className="text-sm text-tertiary">
                                {schedule.description || "Your schedule"} makes {total} tee times on {weekdaysLabel(schedule.weekdays)}. Golfers can book them
                                in Crane from {schedule.startDate || "the first day"}.
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <Button size="md" color="secondary" onClick={() => setCreated(false)}>
                                Keep editing
                            </Button>
                            <Button size="md" href="#">
                                Back to tee schedules
                            </Button>
                        </div>
                    </div>
                </div>
            </AppShell>
        );
    }

    return (
        <FocusContext.Provider value={{ focus, setFocus }}>
            <AppShell activeUrl="/golf/tee-sheet/schedules">
                <div data-wizard-top />
                <PageHeader
                    title="New tee schedule"
                    subtitle="Builds the daily tee sheet. The panel on the right shows what golfers see in Crane as you go."
                    action={
                        <div className="flex items-center gap-2">
                            <Button size="md" color="tertiary">
                                Cancel
                            </Button>
                            <Button size="md" color="secondary">
                                Save draft
                            </Button>
                        </div>
                    }
                />
                <Stepper step={step} visited={visited} onStep={goTo} />

                <div className="grid gap-8 p-6 lg:p-8 xl:grid-cols-[minmax(0,1fr)_380px]">
                    <div className="flex min-w-0 flex-col gap-4">
                        <div className="rounded-2xl bg-primary p-6 shadow-xs ring-1 ring-secondary">
                            {step === "basics" && <StepBasics schedule={schedule} onChange={update} />}
                            {step === "tee-times" && <StepTeeTimes schedule={schedule} onChange={update} />}
                            {step === "who-can-book" && (
                                <StepWhoCanBook schedule={schedule} activeBlock={activeBlock} onActiveBlock={setActiveBlock} onChange={update} />
                            )}
                            {step === "online" && <StepOnline schedule={schedule} activeBlock={activeBlock} onActiveBlock={setActiveBlock} onChange={update} />}
                            {step === "review" && <StepReview schedule={schedule} onChange={update} onGoTo={goTo} />}
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            <Button size="md" color="secondary" iconLeading={ArrowLeft} isDisabled={index === 0} onClick={() => goTo(STEPS[index - 1].id)}>
                                Back
                            </Button>
                            <span className="text-sm text-tertiary">
                                Step {index + 1} of {STEPS.length}
                            </span>
                            {step === "review" ? (
                                <Button size="md" iconLeading={Check} isDisabled={errors.length > 0} onClick={() => setCreated(true)} data-create>
                                    Create schedule
                                </Button>
                            ) : (
                                <Button size="md" iconTrailing={ArrowRight} onClick={() => goTo(STEPS[index + 1].id)} data-next>
                                    Next: {STEPS[index + 1].title}
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="xl:sticky xl:top-6 xl:self-start">
                        <GolferPreview schedule={schedule} step={step} focus={focus} activeBlock={activeBlock} onOpenCrane={() => setCraneOpen(true)} />
                    </div>
                </div>

                <CraneScreensLightbox isOpen={craneOpen} onOpenChange={setCraneOpen} initialId={firstScreenFor(step)} />
            </AppShell>
        </FocusContext.Provider>
    );
};
