import { useQuery } from "@tanstack/react-query";
import { ZodError } from "zod";
import { getTrip } from "../api/timetableApi";

export default function TripStops({
    departureId,
}: {
    departureId: number;
}) {
    const query = useQuery({
        queryKey: ["trip", departureId],
        queryFn: ({ signal }) => getTrip(departureId, signal),
    });

    if (query.isPending) {
        return (
            <p role="status">
                {query.fetchStatus === "paused"
                    ? "Чекање на интернет везу…"
                    : "Учитавање стајалишта…"}
            </p>
        );
    }

    return (
        <>
            {query.isError && (
                <div className="request-error" role="alert">
                    <p>
                        {query.error instanceof ZodError
                            ? "Подаци о стајалиштима нису у очекиваном формату."
                            : "Није могуће учитати стајалишта."}
                    </p>

                    <button
                        type="button"
                        disabled={query.isFetching}
                        onClick={() => void query.refetch()}
                    >
                        Покушај поново
                    </button>
                </div>
            )}

            {query.data && (
                <>
                    <h3>Стајалишта овог поласка</h3>

                    <p>
                        {query.data.startPoint} → {query.data.endPoint}
                    </p>

                    <p className="muted" role="status">
                        {query.isFetching
                            ? "Освежавање стајалишта…"
                            : query.isError
                                ? "Приказани су претходно учитани подаци."
                                : "Планирана времена проласка, без праћења уживо."}
                    </p>

                    {query.data.stops.length === 0 ? (
                        <p>Нема доступних стајалишта за овај полазак.</p>
                    ) : (
                        <ol className="stop-list" aria-label="Стајалишта">
                            {query.data.stops.map((stop, index) => (
                                <li key={`${stop.stanceId}-${index}`}>
                                    <span className="stop-name">{stop.stanceName}</span>
                                    <span className="stop-time">
                                        Планирани пролазак · <time>{stop.stopTime}</time>
                                    </span>
                                </li>
                            ))}
                        </ol>
                    )}
                </>
            )}
        </>
    );
}
