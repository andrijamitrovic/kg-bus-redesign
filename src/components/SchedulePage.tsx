import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bus, RefreshCw } from "lucide-react";
import { ZodError } from "zod";
import {
    getLines,
    getDepartures,
    type DayType,
    type Direction,
} from "../api/timetableApi";
import DepartureRow from "./DepartureRow";
import { normalizeSearch } from "../utils/search";
import { useScheduleParams } from "../hooks/useScheduleParams";

const DAYS = [
    { value: "work_day", label: "Radni dan" },
    { value: "saturday", label: "Subota" },
    { value: "sunday", label: "Nedelja" },
] as const;

const DIRECTIONS = [
    { value: "directionA", label: "Smer A" },
    { value: "directionB", label: "Smer B" },
] as const;

function RequestError({
    error,
    retry,
    busy,
}: {
    error: Error;
    retry: () => void;
    busy: boolean;
}) {
    return (
        <div className="request-error" role="alert">
            <p>
                {error instanceof ZodError
                    ? "Primljeni podaci nisu u očekivanom formatu."
                    : "Nije moguće učitati podatke. Pokušajte ponovo."}
            </p>

            <button type="button" onClick={retry} disabled={busy}>
                <RefreshCw size={16} aria-hidden="true" />
                Pokušaj ponovo
            </button>
        </div>
    );
}

function Departures({
    lineId,
    day,
    direction,
}: {
    lineId: number;
    day: DayType;
    direction: Direction;
}) {
    const query = useQuery({
        queryKey: ["departures", lineId, day],
        queryFn: ({ signal }) => getDepartures(lineId, day, signal),
    });

    if (query.isPending) {
        return (
            <p role="status">
                {query.fetchStatus === "paused"
                    ? "Čekanje na internet vezu…"
                    : "Učitavanje polazaka…"}
            </p>
        );
    }

    const departures = query.data?.[direction];

    return (
        <>
            {query.isError && (
                <RequestError
                    error={query.error}
                    busy={query.isFetching}
                    retry={() => void query.refetch()}
                />
            )}

            {query.data && (
                <p className="muted" role="status">
                    {query.isFetching
                        ? "Osvežavanje polazaka…"
                        : query.isError
                            ? "Prikazani su prethodno učitani podaci."
                            : "Planirana vremena polazaka."}
                </p>
            )}

            {departures && (
                departures.length === 0 ? (
                    <p>Nema polazaka za izabrani dan i smer.</p>
                ) : (
                    <ul className="departure-list" aria-label="Polasci">
                        {departures.map((departure) => (
                            <DepartureRow
                                key={departure.departureId}
                                departure={departure}
                            />
                        ))}
                    </ul>
                )
            )}
        </>
    );
}

export default function SchedulePage() {
    const {
        lineId: selectedLineId,
        day,
        direction,
        updateSchedule,
    } = useScheduleParams();
    const [search, setSearch] = useState("");

    const linesQuery = useQuery({
        queryKey: ["lines"],
        queryFn: ({ signal }) => getLines(signal),
    });

    const lines = linesQuery.data ?? [];
    const searchTerms = normalizeSearch(search)
        .split(" ")
        .filter(Boolean);

    const filteredLines = lines.filter((line) => {
        const searchableText = normalizeSearch(
            `${line.lineIndex} ${line.lineName}`,
        );

        return searchTerms.every((term) => searchableText.includes(term));
    });

    const selectedLine =
        lines.find((line) => line.lineId === selectedLineId) ?? lines[0];

    const selectedLineMatchesSearch = filteredLines.some(
        (line) => line.lineId === selectedLine?.lineId,
    );

    return (
        <main className="schedule-page">
            <header>
                <p className="brand">
                    <Bus size={22} aria-hidden="true" />
                    KG BUS · Nezvanični prototip
                </p>
                <h1>Red vožnje</h1>
                <p>Pronađite polaske za svoju liniju.</p>
            </header>

            {linesQuery.isPending && (
                <p role="status">
                    {linesQuery.fetchStatus === "paused"
                        ? "Čekanje na internet vezu…"
                        : "Učitavanje linija…"}
                </p>
            )}

            {linesQuery.isError && (
                <RequestError
                    error={linesQuery.error}
                    busy={linesQuery.isFetching}
                    retry={() => void linesQuery.refetch()}
                />
            )}

            {linesQuery.isError && lines.length > 0 && (
                <p className="muted">
                    Prikazana je prethodno učitana lista linija.
                </p>
            )}

            {linesQuery.isSuccess && lines.length === 0 && (
                <p>Trenutno nema dostupnih linija.</p>
            )}

            {lines.length > 0 && (
                <div className="line-search">
                    <label htmlFor="line-search">Pretraži linije</label>

                    <input
                        id="line-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Broj linije ili naziv mesta"
                        aria-describedby="line-search-results"
                    />

                    <p
                        id="line-search-results"
                        className="muted"
                        role="status"
                    >
                        {filteredLines.length > 0
                            ? `Broj pronađenih linija: ${filteredLines.length}`
                            : "Nema linija koje odgovaraju pretrazi."}
                    </p>
                </div>
            )}

            {selectedLine && (
                <>
                    <div className="line-picker">
                        <label htmlFor="line">Autobuska linija</label>

                        <select
                            id="line"
                            value={selectedLine.lineId}
                            onChange={(event) =>
                                updateSchedule({
                                    lineId: Number(event.target.value),
                                    day,
                                    direction,
                                })
                            }
                        >
                            {!selectedLineMatchesSearch && (
                                <optgroup label="Trenutno izabrana linija">
                                    <option value={selectedLine.lineId}>
                                        {selectedLine.lineIndex} — {selectedLine.lineName}
                                    </option>
                                </optgroup>
                            )}
                            {filteredLines.map((line) => (
                                <option key={line.lineId} value={line.lineId}>
                                    {line.lineIndex} — {line.lineName}
                                </option>
                            ))}
                        </select>
                    </div>

                    <section aria-labelledby="schedule-title">
                        <h2 id="schedule-title">
                            Linija {selectedLine.lineIndex}
                        </h2>
                        <p>{selectedLine.lineName}</p>

                        <div className="schedule-controls">
                            <fieldset>
                                <legend>Dan</legend>

                                <div className="control-buttons">
                                    {DAYS.map((item) => (
                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={day === item.value}
                                            onClick={() => updateSchedule({
                                                lineId: selectedLine.lineId,
                                                day: item.value,
                                                direction,
                                            })}
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>

                            <fieldset>
                                <legend>Smer</legend>

                                <div className="control-buttons">
                                    {DIRECTIONS.map((item) => (
                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={direction === item.value}
                                            onClick={() => updateSchedule({
                                                lineId: selectedLine.lineId,
                                                day,
                                                direction: item.value,
                                            })}
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>
                        </div>

                        <Departures
                            key={`${selectedLine.lineId}-${day}-${direction}`}
                            lineId={selectedLine.lineId}
                            day={day}
                            direction={direction}
                        />
                    </section>
                </>
            )}

            <footer>
                Izvor podataka:{" "}
                <a href="https://www.kgbus.rs/red-voznje-3/">
                    KG BUS red vožnje
                </a>
            </footer>
        </main>
    );
}
