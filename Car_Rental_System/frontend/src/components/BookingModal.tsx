import { useState } from "react";
import { ArrowRight, ShieldCheck, X } from "lucide-react";
import type { Car } from "../services/api";
import { CarPhoto } from "./CarPhoto";
import { money } from "./common";

export function BookingModal({
  car,
  onClose,
  onConfirm,
  loading,
  error,
}: {
  car: Car;
  onClose: () => void;
  onConfirm: (start: string, end: string) => void;
  loading: boolean;
  error: string;
}) {
  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const [start, setStart] = useState(minDate);
  const [end, setEnd] = useState(() => {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  });
  const days = Math.max(0, Math.round((new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86400000));
  const total = days * Number(car.price_per_day);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="book-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <div className="modal-car-photo"><CarPhoto car={car} /></div>
        <p className="eyebrow">YOUR NEXT DRIVE</p>
        <h2 id="book-title">Book the {car.model}</h2>
        <p className="muted">{car.brand} · {money(car.price_per_day)} per day</p>
        <div className="booking-dates">
          <label>Pick-up date<input type="date" min={minDate} value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label>Return date<input type="date" min={start || minDate} value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
        <div className="booking-total">
          <span>{days} {days === 1 ? "day" : "days"} · estimated total</span>
          <strong>{money(total)}</strong>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button
          className="button button-dark button-full"
          disabled={loading || days < 1}
          type="button"
          onClick={() => onConfirm(start, end)}
        >
          {loading ? "Confirming..." : <>Confirm booking <ArrowRight size={17} /></>}
        </button>
        <p className="modal-footnote"><ShieldCheck size={14} /> Secure booking · No hidden fees</p>
      </section>
    </div>
  );
}
