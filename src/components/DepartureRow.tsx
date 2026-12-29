import { useEffect, useId, useRef, useState } from "react";
import { ChevronRight, X } from "lucide-react";
import type { Departure } from "../api/timetableApi";
import TripStops from "./TripStops";

export default function DepartureRow({
    departure,
    isNext = false,
}: {
    departure: Departure;
    isNext?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        if (!open) return;

        const dialog = dialogRef.current;
        if (!dialog) return;

        dialog.showModal();

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            dialog.close();
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    function closeDialog() {
        dialogRef.current?.close();
    }

    return (
        <li className={`departure-row${isNext ? " departure-row-next" : ""}`}>
            <button
                type="button"
                className="departure-toggle"
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
            >
                <time>{departure.departureTime}</time>
                <span>
                    {isNext && <span className="next-departure-badge">Следећи планирани полазак</span>}
                    {departure.routeName}
                </span>
                <ChevronRight size={20} aria-hidden="true" />
            </button>

            {open && (
                <dialog
                    ref={dialogRef}
                    className="trip-dialog"
                    aria-labelledby={titleId}
                    onClose={() => setOpen(false)}
                    onClick={(event) => {
                        if (event.target !== event.currentTarget) return;

                        const bounds = event.currentTarget.getBoundingClientRect();

                        if (
                            event.clientX < bounds.left ||
                            event.clientX > bounds.right ||
                            event.clientY < bounds.top ||
                            event.clientY > bounds.bottom
                        ) {
                            closeDialog();
                        }
                    }}
                >
                    <header className="trip-dialog-header">
                        <div>
                            <p className="trip-dialog-label">
                                Полазак у {departure.departureTime}
                            </p>
                            <h2 id={titleId}>{departure.routeName}</h2>
                        </div>

                        <button
                            type="button"
                            className="dialog-close"
                            aria-label="Затвори приказ стајалишта"
                            onClick={closeDialog}
                            autoFocus
                        >
                            <X size={22} aria-hidden="true" />
                        </button>
                    </header>

                    <div className="trip-dialog-content">
                        <TripStops departureId={departure.departureId} />
                    </div>
                </dialog>
            )}
        </li>
    );
}
