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
                    ? "Čekanje na internet vezu…"
                    : "Učitavanje stajališta…"}
            </p>
        );
    }

    return (
        <>
            {query.isError && (
                <div className="request-error" role="alert">
                    <p>
                        {query.error instanceof ZodError
                            ? "Podaci o stajalištima nisu u očekivanom formatu."
                            : "Nije moguće učitati stajališta."}
                    </p>

                    <button
                        type="button"
                        disabled={query.isFetching}
                        onClick={() => void query.refetch()}
                    >
                        Pokušaj ponovo
                    </button>
                </div>
            )}

            {query.data && (
                <>
                    <h3>Stajališta ovog polaska</h3>

                    <p>
                        {query.data.startPoint} → {query.data.endPoint}
                    </p>

                    <p className="muted" role="status">
                        {query.isFetching
                            ? "Osvežavanje stajališta…"
                            : query.isError
                                ? "Prikazani su prethodno učitani podaci."
                                : "Planirana vremena prolaska, bez praćenja uživo."}
                    </p>

                    {query.data.stops.length === 0 ? (
                        <p>Nema dostupnih stajališta za ovaj polazak.</p>
                    ) : (
                        <ol className="stop-list" aria-label="Stajališta">
                            {query.data.stops.map((stop, index) => (
                                <li key={`${stop.stanceId}-${index}`}>
                                    <span className="stop-name">{stop.stanceName}</span>
                                    <span className="stop-time">
                                        Planirani prolazak · <time>{stop.stopTime}</time>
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