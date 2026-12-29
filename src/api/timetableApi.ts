import { z } from "zod";

const API_BASE = "https://gas-kg.herokuapp.com/timetable";

const BusLineSchema = z.object({
    lineId: z.number().int().positive(),
    lineIndex: z.string(),
    lineName: z.string(),
});

const DepartureSchema = z.object({
    departureId: z.number().int().positive(),
    departureTime: z.string().regex(/^\d{2}:[0-5]\d$/),
    routeName: z.string(),
});

const LineScheduleSchema = BusLineSchema.extend({
    directionA: z.array(DepartureSchema),
    directionB: z.array(DepartureSchema),
});

export type BusLine = z.infer<typeof BusLineSchema>;
export type LineSchedule = z.infer<typeof LineScheduleSchema>;
export type DayType = "work_day" | "saturday" | "sunday";
export type Direction = "directionA" | "directionB";

async function fetchJson(
    path: string,
    signal?: AbortSignal,
): Promise<unknown> {
    const response = await fetch(`${API_BASE}${path}`, { signal });

    if (!response.ok) {
        throw new Error(`Timetable request failed (${response.status})`);
    }

    return response.json();
}

export async function getLines(signal?: AbortSignal) {
    const data = await fetchJson("/lines", signal);
    return z.array(BusLineSchema).parse(data);
}

export async function getDepartures(
    lineId: number,
    day: DayType,
    signal?: AbortSignal,
) {
    const data = await fetchJson(
        `/lines/${lineId}/departures?day=${day}`,
        signal,
    );

    return LineScheduleSchema.parse(data);
}

const TripSchema = z.object({
    departureId: z.number().int().positive(),
    startPoint: z.string(),
    endPoint: z.string(),
    stops: z.array(
        z.object({
            stanceId: z.number().int().positive(),
            stanceName: z.string(),
            stopTime: z.string().regex(/^\d{2}:[0-5]\d$/),
        }),
    ),
});

export type Departure = z.infer<typeof DepartureSchema>;

export async function getTrip(
    departureId: number,
    signal?: AbortSignal,
) {
    const data = await fetchJson(`/trips/${departureId}`, signal);
    return TripSchema.parse(data);
}