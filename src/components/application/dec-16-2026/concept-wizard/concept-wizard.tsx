"use client";

import { useCallback, useState } from "react";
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
import { STEPS } from "./model";
import type { WizardState } from "./state";
import { checks, initialState, normalize, previewFrom } from "./state";
import { StepBasics } from "./step-basics";
import { StepOnline } from "./step-online";
import { StepReview } from "./step-review";
import { StepTeeTimes } from "./step-tee-times";
import { StepWhoCanBook } from "./step-who-can-book";
import { dayCount, slotCount, toSchedules } from "./week";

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
    /** A change to make to the starting state (for stories: fill in hours, set a status…). */
    setup?: (s: WizardState) => WizardState;
}

/**
 * Concept C: a step-by-step wizard for a new tee schedule, with a live "What golfers see" mock of
 * Crane beside every step. Each field carries one line of context and lights up the part of the
 * golfer's page it changes. All of it reads one state; the phone is `previewFrom(state)`.
 */
export const ConceptWizard = ({ initialSchedule, initialStep = "basics", initialCraneOpen = false, initialFocus = null, setup }: ConceptWizardProps) => {
    const [state, setState] = useState<WizardState>(() => {
        const s = normalize(initialState(initialSchedule));
        return setup ? normalize(setup(s)) : s;
    });
    const [step, setStep] = useState<StepId>(initialStep);
    const [visited, setVisited] = useState<Set<StepId>>(() => new Set(STEPS.slice(0, STEPS.findIndex((s) => s.id === initialStep) + 1).map((s) => s.id)));
    const [focus, setFocusState] = useState<FocusKey | null>(initialFocus);
    const [craneOpen, setCraneOpen] = useState(initialCraneOpen);
    const [created, setCreated] = useState(false);

    /** Every change goes through here, then `normalize`, so derived bits never go stale. */
    const onState = useCallback((recipe: (s: WizardState) => WizardState) => setState((s) => normalize(recipe(s))), []);
    const setFocus = useCallback(
        (next: FocusKey | null) => {
            setFocusState(next);
            // Focusing a day's field shows that day on the phone; a block's field picks that block.
            if (next?.day !== undefined) onState((s) => (s.previewDay === next.day ? s : { ...s, previewDay: next.day ?? null }));
        },
        [onState],
    );

    const schedule = state.schedule;
    const slots = slotCount(state.week);
    const view = previewFrom(state);
    const index = STEPS.findIndex((s) => s.id === step);
    const errors = checks(state).filter((c) => c.tone === "error");
    /** For the Who can book / Online steps: only the slots in use, and never drop the others' settings. */
    const slotSchedule = { ...schedule, parts: schedule.parts.slice(0, slots) };
    const updateSchedule = (next: Partial<TeeSchedule>) =>
        onState((s) => ({
            ...s,
            schedule: { ...s.schedule, ...next, parts: next.parts ? [...next.parts, ...s.schedule.parts.slice(next.parts.length)] : s.schedule.parts },
        }));
    const setActiveBlock = (activeBlock: number) => onState((s) => ({ ...s, activeBlock }));

    const goTo = (next: StepId) => {
        setStep(next);
        setFocusState(null);
        setVisited((v) => new Set(v).add(next));
        document.querySelector("[data-wizard-top]")?.scrollIntoView({ block: "start" });
    };

    if (created) {
        const total = state.week.reduce((n, d) => n + dayCount(d), 0);
        const saved = state.status === "open" ? toSchedules(schedule, state.week).length : 1;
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
                                {state.status === "open"
                                    ? `${schedule.description || "Your schedule"} makes ${total} tee times a week, saved as ${saved} tee ${saved === 1 ? "schedule" : "schedules"}. Golfers can book them in Crane from ${schedule.startDate || "the first day"}.`
                                    : `${schedule.description || "Your schedule"} is saved as "${view.status?.title ?? ""}". Golfers see that in Crane.`}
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
                            {step === "basics" && <StepBasics state={state} onState={onState} />}
                            {step === "tee-times" && <StepTeeTimes state={state} onState={onState} />}
                            {step === "who-can-book" && (
                                <StepWhoCanBook
                                    schedule={slotSchedule}
                                    activeBlock={state.activeBlock}
                                    onActiveBlock={setActiveBlock}
                                    onChange={updateSchedule}
                                />
                            )}
                            {step === "online" && (
                                <StepOnline schedule={slotSchedule} activeBlock={state.activeBlock} onActiveBlock={setActiveBlock} onChange={updateSchedule} />
                            )}
                            {step === "review" && <StepReview state={state} onChange={updateSchedule} onGoTo={goTo} />}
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
                        <GolferPreview
                            view={view}
                            step={step}
                            focus={focus}
                            onOpenCrane={() => setCraneOpen(true)}
                            onPickDay={(previewDay) => onState((s) => ({ ...s, previewDay }))}
                        />
                    </div>
                </div>

                <CraneScreensLightbox isOpen={craneOpen} onOpenChange={setCraneOpen} initialId={firstScreenFor(step)} />
            </AppShell>
        </FocusContext.Provider>
    );
};
