import type { DayType, Departure } from "../api/timetableApi";

const belgradeClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Belgrade",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

export function getNextDeparture(
    departures: Departure[],
    selectedDay: DayType,
    now: Date,
) {
    const parts = belgradeClock.formatToParts(now);
    const part = (type: string) => parts.find((item) => item.type === type)?.value;
    const weekday = part("weekday");
    const today: DayType = weekday === "Sat" ? "saturday"
        : weekday === "Sun" ? "sunday" : "work_day";

    if (selectedDay !== today) return { isToday: false, departure: undefined };

    const currentMinute = Number(part("hour")) * 60 + Number(part("minute"));
    let next: Departure | undefined;
    let nextMinute = Infinity;

    for (const departure of departures) {
        const match = /^(\d{2}):([0-5]\d)$/.exec(departure.departureTime);
        if (!match) continue;
        const hour = Number(match[1]);
        // Extended service-day times (24:xx+) need a service-date model.
        if (hour > 23) continue;
        const minute = hour * 60 + Number(match[2]);
        // Times have minute precision: retain the current minute's departure.
        if (minute >= currentMinute && minute < nextMinute) {
            next = departure;
            nextMinute = minute;
        }
    }

    return { isToday: true, departure: next };
}
