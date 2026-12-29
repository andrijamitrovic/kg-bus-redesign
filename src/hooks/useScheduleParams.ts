import { useSyncExternalStore } from "react";
import type { DayType, Direction } from "../api/timetableApi";

const URL_CHANGE_EVENT = "schedule-url-change";

function subscribe(onChange: () => void) {
    window.addEventListener("popstate", onChange);
    window.addEventListener(URL_CHANGE_EVENT, onChange);

    return () => {
        window.removeEventListener("popstate", onChange);
        window.removeEventListener(URL_CHANGE_EVENT, onChange);
    };
}

function getSnapshot() {
    return window.location.search;
}

function getServerSnapshot() {
    return "";
}

type ScheduleUpdate = {
    lineId?: number;
    day?: DayType;
    direction?: Direction;
};

function updateSchedule(update: ScheduleUpdate) {
    const url = new URL(window.location.href);

    if (update.lineId !== undefined) {
        url.searchParams.set("line", String(update.lineId));
    }

    if (update.day !== undefined) {
        url.searchParams.set("day", update.day);
    }

    if (update.direction !== undefined) {
        url.searchParams.set(
            "direction",
            update.direction === "directionA" ? "A" : "B",
        );
    }

    if (url.href === window.location.href) return;

    window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(URL_CHANGE_EVENT));
}

export function useScheduleParams() {
    const search = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSnapshot,
    );

    const params = new URLSearchParams(search);
    const rawLine = params.get("line");
    const parsedLine = Number(rawLine);

    const lineId =
        rawLine !== null &&
            /^\d+$/.test(rawLine) &&
            Number.isSafeInteger(parsedLine) &&
            parsedLine > 0
            ? parsedLine
            : null;

    const rawDay = params.get("day");
    const day: DayType =
        rawDay === "saturday" || rawDay === "sunday"
            ? rawDay
            : "work_day";

    const direction: Direction =
        params.get("direction") === "B" ? "directionB" : "directionA";

    return { lineId, day, direction, updateSchedule };
}