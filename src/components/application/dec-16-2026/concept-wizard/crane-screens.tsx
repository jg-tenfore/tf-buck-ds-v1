"use client";

import { useState } from "react";
import { Button as AriaButton, Heading as AriaHeading } from "react-aria-components";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { Badge } from "@/components/base/badges/badges";
import { CloseButton } from "@/components/base/buttons/close-button";
import { cx } from "@/utils/cx";
import type { StepId } from "./model";

/**
 * Real screenshots of Crane's tee-time screens, captured from the Crane Storybook on Dec 16, 2026
 * (mobile web at 390 px). Personal names and emails were swapped for invented ones before capture.
 */
export const CRANE_SCREENS: { id: string; src: string; title: string; caption: string; device: string; steps: StepId[] }[] = [
    {
        id: "tee-times",
        src: "/crane-previews/tee-times-mobile.png",
        title: "Tee times · top of the page",
        caption: "Course, date, players and holes filters, then the day strip. Basics (courses, dates, days) shapes this part.",
        device: "Mobile web",
        steps: ["basics"],
    },
    {
        id: "tee-times-list",
        src: "/crane-previews/tee-times-list-mobile.png",
        title: "Tee times · the list",
        caption: 'One card per tee time, with holes and players. A "Back 9" bar marks times that start on hole 10.',
        device: "Mobile web",
        steps: ["tee-times", "who-can-book"],
    },
    {
        id: "tee-times-desktop",
        src: "/crane-previews/tee-times-desktop.png",
        title: "Tee times · desktop",
        caption: "The same page on a computer: the times sit in a grid of four.",
        device: "Desktop web",
        steps: ["tee-times"],
    },
    {
        id: "checkout",
        src: "/crane-previews/checkout-mobile.png",
        title: "Checkout · top",
        caption: "After a golfer taps a time. Notices and the booking summary come first.",
        device: "Mobile web",
        steps: ["online"],
    },
    {
        id: "checkout-details",
        src: "/crane-previews/checkout-details-mobile.png",
        title: "Checkout · players, holes, transportation",
        caption: "Min players, the 9 or 18 choice and Cart or Walking all show up here.",
        device: "Mobile web",
        steps: ["who-can-book"],
    },
    {
        id: "confirmation",
        src: "/crane-previews/confirmation-mobile.png",
        title: "Confirmation",
        caption: "What the golfer sees once the tee time is booked.",
        device: "Mobile web",
        steps: ["review"],
    },
    {
        id: "app-details",
        src: "/crane-previews/app-tee-time-details.png",
        title: "iPhone app · tee time details",
        caption: "The booked round in the iPhone app: date, time, course, holes, players and transport.",
        device: "iPhone app",
        steps: ["review"],
    },
];

export const firstScreenFor = (step: StepId) => CRANE_SCREENS.find((s) => s.steps.includes(step))?.id ?? CRANE_SCREENS[0].id;

/** "See it in Crane": a lightbox of the real Crane screens, to hold up against the mock. */
export const CraneScreensLightbox = ({ isOpen, onOpenChange, initialId }: { isOpen: boolean; onOpenChange: (open: boolean) => void; initialId?: string }) => {
    const [selected, setSelected] = useState(initialId ?? CRANE_SCREENS[0].id);
    const [lastInitial, setLastInitial] = useState(initialId);
    if (initialId !== lastInitial) {
        setLastInitial(initialId);
        if (initialId) setSelected(initialId);
    }
    const screen = CRANE_SCREENS.find((s) => s.id === selected) ?? CRANE_SCREENS[0];

    return (
        <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable>
            <Modal className="max-w-6xl">
                <Dialog aria-label="See it in Crane" className="overflow-hidden rounded-2xl bg-primary shadow-xl">
                    {({ close }) => (
                        <div className="flex w-full flex-col">
                            <div className="flex items-start justify-between gap-4 border-b border-secondary px-6 py-4">
                                <div className="flex flex-col gap-0.5">
                                    <AriaHeading slot="title" className="text-lg font-semibold text-primary">
                                        See it in Crane
                                    </AriaHeading>
                                    <p className="text-sm text-tertiary">Real screens from the Crane app and web. Compare them with the live mock.</p>
                                </div>
                                <CloseButton onPress={close} label="Close" />
                            </div>
                            <div className="flex max-h-[78vh] min-h-0">
                                <ul className="flex w-72 shrink-0 flex-col gap-1 overflow-y-auto border-r border-secondary p-3" aria-label="Crane screens">
                                    {CRANE_SCREENS.map((s) => (
                                        <li key={s.id}>
                                            <AriaButton
                                                data-crane-screen={s.id}
                                                onPress={() => setSelected(s.id)}
                                                className={cx(
                                                    "flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2",
                                                    s.id === screen.id ? "bg-active" : "hover:bg-primary_hover",
                                                )}
                                            >
                                                <img
                                                    src={s.src}
                                                    alt=""
                                                    className="h-14 w-10 shrink-0 rounded-md object-cover object-top ring-1 ring-secondary"
                                                />
                                                <span className="flex min-w-0 flex-col">
                                                    <span className="truncate text-sm font-medium text-primary">{s.title}</span>
                                                    <span className="text-xs text-tertiary">{s.device}</span>
                                                </span>
                                            </AriaButton>
                                        </li>
                                    ))}
                                </ul>
                                <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto bg-secondary p-6">
                                    <div className="flex items-center gap-2">
                                        <p className="text-md font-semibold text-primary">{screen.title}</p>
                                        <Badge size="sm" type="pill-color" color="gray">
                                            {screen.device}
                                        </Badge>
                                    </div>
                                    <p className="text-sm text-tertiary">{screen.caption}</p>
                                    <img
                                        src={screen.src}
                                        alt={`Crane: ${screen.title}`}
                                        className={cx("mx-auto rounded-xl", screen.device === "Desktop web" ? "w-full" : "max-h-[62vh] w-auto")}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
};
