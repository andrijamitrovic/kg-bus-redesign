import { useEffect, useState } from "react";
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
import { getNextDeparture } from "../utils/nextDeparture";

const DAYS = [
    { value: "work_day", label: "Радни дан" },
    { value: "saturday", label: "Субота" },
    { value: "sunday", label: "Недеља" },
] as const;

const DIRECTIONS = [
    { value: "directionA", label: "Смер А" },
    { value: "directionB", label: "Смер Б" },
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
                    ? "Примљени подаци нису у очекиваном формату."
                    : "Није могуће учитати податке. Покушајте поново."}
            </p>

            <button type="button" onClick={retry} disabled={busy}>
                <RefreshCw size={16} aria-hidden="true" />
                Покушај поново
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
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        function tick() {
            setNow(new Date());
            timer = setTimeout(tick, 60_000 - Date.now() % 60_000);
        }
        timer = setTimeout(tick, 60_000 - Date.now() % 60_000);
        function refresh() {
            clearTimeout(timer);
            tick();
        }
        document.addEventListener("visibilitychange", refresh);
        window.addEventListener("focus", refresh);
        return () => {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", refresh);
            window.removeEventListener("focus", refresh);
        };
    }, []);

    const query = useQuery({
        queryKey: ["departures", lineId, day],
        queryFn: ({ signal }) => getDepartures(lineId, day, signal),
    });

    if (query.isPending) {
        return (
            <p role="status">
                {query.fetchStatus === "paused"
                    ? "Чекање на интернет везу…"
                    : "Учитавање полазака…"}
            </p>
        );
    }

    const departures = query.data?.[direction];
    const next = getNextDeparture(departures ?? [], day, now);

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
                        ? "Освежавање полазака…"
                        : query.isError
                            ? "Приказани су претходно учитани подаци."
                            : "Планирана времена полазака."}
                </p>
            )}

            {departures && departures.length > 0 && (
                <div className="next-departure-summary">
                    <p role="status">
                        {!next.isToday
                            ? "Следећи полазак се истиче само за данашњи тип дана."
                            : next.departure
                                ? `Следећи планирани полазак: ${next.departure.departureTime}`
                                : "Нема више планираних полазака данас."}
                    </p>
                    <p className="muted">
                        Редован распоред, без празничних измена и праћења уживо.
                    </p>
                </div>
            )}

            {departures && (
                departures.length === 0 ? (
                    <p>Нема полазака за изабрани дан и смер.</p>
                ) : (
                    <ul className="departure-list" aria-label="Поласци">
                        {departures.map((departure) => (
                            <DepartureRow
                                key={departure.departureId}
                                departure={departure}
                                isNext={departure.departureId === next.departure?.departureId}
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
                    КГ БУС · Незванични прототип
                </p>
                <h1>Ред вожње</h1>
                <p>Пронађите поласке за своју линију.</p>
            </header>

            {linesQuery.isPending && (
                <p role="status">
                    {linesQuery.fetchStatus === "paused"
                        ? "Чекање на интернет везу…"
                        : "Учитавање линија…"}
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
                    Приказана је претходно учитана листа линија.
                </p>
            )}

            {linesQuery.isSuccess && lines.length === 0 && (
                <p>Тренутно нема доступних линија.</p>
            )}

            {lines.length > 0 && (
                <div className="line-search">
                    <label htmlFor="line-search">Претражи линије</label>

                    <input
                        id="line-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Број линије или назив места"
                        aria-describedby="line-search-results"
                    />

                    <p
                        id="line-search-results"
                        className="muted"
                        role="status"
                    >
                        {filteredLines.length > 0
                            ? `Број пронађених линија: ${filteredLines.length}`
                            : "Нема линија које одговарају претрази."}
                    </p>
                </div>
            )}

            {selectedLine && (
                <>
                    <div className="line-picker">
                        <label htmlFor="line">Аутобуска линија</label>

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
                                <optgroup label="Тренутно изабрана линија">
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
                            Линија {selectedLine.lineIndex}
                        </h2>
                        <p>{selectedLine.lineName}</p>

                        <div className="schedule-controls">
                            <fieldset>
                                <legend>Дан</legend>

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
                                <legend>Смер</legend>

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
                Извор података:{" "}
                <a href="https://www.kgbus.rs/red-voznje-3/">
                    КГ БУС ред вожње
                </a>
            </footer>
        </main>
    );
}
