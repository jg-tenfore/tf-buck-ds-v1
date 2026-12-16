"use client";

/**
 * Working demos for the Dec 16 "Time field" page: today's picker, the old arrow picker it replaced,
 * and the options that came out of the Dec 15 call. Times are whole minutes after midnight.
 */
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "@untitledui/icons";
import { lastTeeTime, teeTimes } from "@/components/application/tee-schedules/data";
import { TimePicker, formatTime, parseTime } from "@/components/application/time-picker/time-picker";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";

const t = (h: number, m = 0) => h * 60 + m;

/* ------------------------------------------------------------------ */
/*  Parsing with context                                               */
/* ------------------------------------------------------------------ */

/**
 * Reads a typed tee time. With no AM/PM, a time that has to come after `after` (a stop after its
 * start) takes whichever half of the day lands it later; otherwise 5–11 reads as morning and 12–4 as
 * afternoon, which is how tee sheets run. Returns null for anything that isn't a time.
 */
export const parseTeeTime = (text: string, after?: number): number | null => {
    const am = parseTime(text, "AM");
    if (am === null) return null;
    // AM/PM (or noon/midnight) typed, or 24-hour time like 1830: nothing to guess.
    if (/[ap]|noon|midnight/i.test(text) || Math.floor(am / 60) >= 13) return am;
    const pm = parseTime(text, "PM") ?? am;
    if (after !== undefined) return am > after ? am : pm;
    const hour = Math.floor(am / 60) % 12 || 12;
    return hour >= 5 && hour <= 11 ? am : pm;
};

/* ------------------------------------------------------------------ */
/*  The old picker (arrows only)                                       */
/* ------------------------------------------------------------------ */

/** The picker before the custom one: arrows on hour and minute, defaulting to the time it is now. */
export const OldArrowPicker = ({ target = t(16, 20) }: { target?: number }) => {
    const [value, setValue] = useState(t(9, 12));
    const [clicks, setClicks] = useState(0);
    const bump = (minutes: number) => {
        setValue((v) => (v + minutes + 1440) % 1440);
        setClicks((c) => c + 1);
    };
    const h = Math.floor(value / 60);
    const m = value % 60;
    const Arrow = ({ up, onPress, label }: { up?: boolean; onPress: () => void; label: string }) => (
        <button
            type="button"
            aria-label={label}
            onClick={onPress}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md text-fg-quaternary hover:bg-primary_hover hover:text-fg-secondary"
        >
            {up ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </button>
    );
    return (
        <div className="flex w-72 flex-col gap-3 rounded-xl bg-primary p-4 shadow-lg ring-1 ring-secondary_alt">
            <div className="flex items-center justify-center gap-3">
                <div className="flex flex-col items-center">
                    <Arrow up label="Hour up" onPress={() => bump(60)} />
                    <span className="text-display-xs font-semibold text-primary tabular-nums">{String(h % 12 || 12).padStart(2, "0")}</span>
                    <Arrow label="Hour down" onPress={() => bump(-60)} />
                </div>
                <span className="text-display-xs font-semibold text-tertiary">:</span>
                <div className="flex flex-col items-center">
                    <Arrow up label="Minute up" onPress={() => bump(1)} />
                    <span className="text-display-xs font-semibold text-primary tabular-nums">{String(m).padStart(2, "0")}</span>
                    <Arrow label="Minute down" onPress={() => bump(-1)} />
                </div>
                <button
                    type="button"
                    onClick={() => bump(value < 720 ? 720 : -720)}
                    className="ml-1 cursor-pointer rounded-md px-2 py-1 text-sm font-semibold text-secondary ring-1 ring-primary"
                >
                    {h < 12 ? "AM" : "PM"}
                </button>
            </div>
            <div className="flex items-center justify-between text-xs text-tertiary">
                <span>
                    Goal: <b className="text-secondary">{formatTime(target)}</b>
                </span>
                <span className={cx("font-semibold", value === target ? "text-success-primary" : "text-secondary")}>
                    {clicks} {clicks === 1 ? "click" : "clicks"}
                    {value === target && " · there"}
                </span>
            </div>
            <div className="flex justify-end gap-2">
                <Button size="sm" color="secondary" onClick={() => (setValue(t(9, 12)), setClicks(0))}>
                    Reset
                </Button>
                <Button size="sm">Select</Button>
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  Today's picker and the typed-only field                            */
/* ------------------------------------------------------------------ */

/** Production today: type it, or pick from a list every 15 minutes. */
export const TodaysPicker = () => <TimePicker className="w-56" label="Start time" interval={15} defaultValue={t(7, 41)} />;

/** Option 1: type it, no list. The hint says how. */
export const TypedOnly = ({ label = "First tee time", defaultValue = t(6, 30) }: { label?: string; defaultValue?: number | null }) => (
    <TimePicker className="w-56" label={label} showList={false} defaultValue={defaultValue} placeholder="e.g. 6:30 AM" hint="Type it: 630a, 6:30 pm, 1830" />
);

/* ------------------------------------------------------------------ */
/*  Option 2: the list follows the gap                                 */
/* ------------------------------------------------------------------ */

/** The last tee time is picked from the times the gap actually makes, so the list is short and every option is real. */
export const ListFollowsGap = () => {
    const [start, setStart] = useState<number | null>(t(7, 30));
    const [gap, setGap] = useState(10);
    const times = useMemo(() => (start === null ? [] : teeTimes({ start, gap, stop: t(23, 59), atTeeTimeNumber: null })), [start, gap]);
    const [last, setLast] = useState<number | null>(t(10, 40));
    const snapped = last === null || !times.length ? null : times.reduce((a, b) => (Math.abs(b - last) < Math.abs(a - last) ? b : a));
    const count = snapped === null || start === null ? 0 : teeTimes({ start, gap, stop: snapped, atTeeTimeNumber: null }).length;
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-start gap-3">
                <TimePicker className="w-44" label="First tee time" showList={false} value={start} onChange={setStart} />
                <div className="flex w-32 flex-col gap-1.5">
                    <span className="text-sm font-medium text-secondary">Every</span>
                    <div className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 shadow-xs ring-1 ring-primary ring-inset">
                        <input
                            aria-label="Minutes between tee times"
                            type="number"
                            min={1}
                            max={60}
                            value={gap}
                            onChange={(e) => setGap(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full bg-transparent text-md text-primary outline-hidden"
                        />
                        <span className="text-md text-tertiary">min</span>
                    </div>
                </div>
                {start !== null && (
                    <TimePicker
                        className="w-48"
                        label="Last tee time"
                        interval={gap}
                        minTime={start}
                        openTo={snapped ?? start}
                        value={snapped}
                        onChange={setLast}
                        hint="Only times the gap makes"
                    />
                )}
            </div>
            <p className="text-sm text-tertiary">
                {count} tee times{start !== null && snapped !== null && ` · ${formatTime(start)} to ${formatTime(snapped)}, every ${gap} min`}. No more typing
                10:41 to get 10:40.
            </p>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  Option 3: start and stop in one box                                */
/* ------------------------------------------------------------------ */

export type RangeResult =
    { ok: true; start: number; stop: number; last: number; gap: number; count: number; gapGuessed: boolean } | { ok: false; message: string };

/** "6:30a – 10:40a every 10" → first, last, gap. A stop with no AM/PM lands after the start. */
export const parseRange = (text: string, defaultGap = 10): RangeResult => {
    const gapMatch = /every\s*(\d{1,3})\s*(?:m|min|mins|minutes)?/i.exec(text);
    const gap = gapMatch ? Number(gapMatch[1]) : defaultGap;
    const body = text.replace(/every\s*\d{1,3}\s*(?:m|min|mins|minutes)?/i, "").trim();
    const parts = body.split(/\s*(?:–|—|-|to|until|till)\s*/i).filter(Boolean);
    if (parts.length !== 2) return { ok: false, message: "Type a first and last time, like 6:30a – 10:40a" };
    const start = parseTeeTime(parts[0]);
    if (start === null) return { ok: false, message: `“${parts[0]}” isn't a time` };
    const stop = parseTeeTime(parts[1], start);
    if (stop === null) return { ok: false, message: `“${parts[1]}” isn't a time` };
    if (stop <= start) return { ok: false, message: "The last time has to be after the first" };
    if (gap < 1) return { ok: false, message: "The gap has to be at least 1 minute" };
    const part = { start, gap, stop, atTeeTimeNumber: null };
    return { ok: true, start, stop, last: lastTeeTime(part), gap, count: teeTimes(part).length, gapGuessed: !gapMatch };
};

export const RangeInOneBox = ({ defaultText = "630a - 1041 every 10" }: { defaultText?: string }) => {
    const [text, setText] = useState(defaultText);
    const r = parseRange(text);
    return (
        <div className="flex w-full max-w-lg flex-col gap-2">
            <Input label="Tee times" value={text} onChange={setText} placeholder="6:30a – 10:40a every 10" hint="First – last, and how far apart" />
            <div className={cx("rounded-lg px-3 py-2 text-sm", r.ok ? "bg-success-primary text-success-primary" : "bg-error-primary text-error-primary")}>
                {r.ok ? (
                    <>
                        <b>
                            {formatTime(r.start)} – {formatTime(r.last)}
                        </b>
                        , every {r.gap} min · {r.count} tee times
                        {r.gapGuessed && " · no gap typed, so 10 min"}
                        {r.stop !== r.last && ` · you typed ${formatTime(r.stop)}; the last time the gap reaches is ${formatTime(r.last)}`}
                    </>
                ) : (
                    r.message
                )}
            </div>
        </div>
    );
};

/* ------------------------------------------------------------------ */
/*  The typing rules, live                                             */
/* ------------------------------------------------------------------ */

export const PARSE_EXAMPLES = ["630a", "630p", "6:30 pm", "6", "4", "452", "1830", "noon", "7.15a", "6:75", "13:00pm", "abc"];

export const ParseTable = () => (
    <table className="w-full text-left text-sm">
        <thead>
            <tr className="border-b border-secondary text-xs font-medium text-tertiary">
                <th className="py-2 pr-4 font-medium">Typed</th>
                <th className="py-2 pr-4 font-medium">Becomes</th>
                <th className="py-2 font-medium">Why</th>
            </tr>
        </thead>
        <tbody>
            {PARSE_EXAMPLES.map((ex) => {
                const v = parseTeeTime(ex);
                const why =
                    v === null
                        ? "Not a time: the field turns red and says so"
                        : /[ap]/i.test(ex) || /noon/i.test(ex)
                          ? "AM/PM was typed"
                          : Math.floor(v / 60) >= 13 && /^\d{4}$/.test(ex)
                            ? "24-hour time"
                            : Math.floor(v / 60) < 12
                              ? "No AM/PM: 5–11 reads as morning"
                              : "No AM/PM: 12–4 reads as afternoon";
                return (
                    <tr key={ex} className="border-b border-secondary last:border-0">
                        <td className="py-2 pr-4 font-mono text-secondary">{ex}</td>
                        <td className={cx("py-2 pr-4 font-semibold", v === null ? "text-error-primary" : "text-primary")}>
                            {v === null ? "Flagged" : formatTime(v)}
                        </td>
                        <td className="py-2 text-tertiary">{why}</td>
                    </tr>
                );
            })}
        </tbody>
    </table>
);
