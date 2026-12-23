import { useState } from "react";
import { ArrowRight, BadgeCheck, CalendarDays, CarFront, Heart } from "lucide-react";
import type { Car } from "../services/api";
import { CarPhoto } from "./CarPhoto";
import { money } from "./common";

export function VehicleCard({
  car,
  onBook,
}: {
  car: Car;
  onBook: (car: Car) => void;
}) {
  const [favorite, setFavorite] = useState(false);
  return (
    <article className="vehicle-card">
      <div className="vehicle-photo-wrap">
        <CarPhoto car={car} />
        <span className={`availability-pill${car.is_available ? "" : " unavailable"}`}>
          <span /> {car.is_available ? "Available" : "Booked"}
        </span>
        <button
          className={`favorite-button${favorite ? " favorited" : ""}`}
          type="button"
          aria-label={favorite ? "Remove from saved cars" : "Save car"}
          onClick={() => setFavorite(!favorite)}
        >
          <Heart size={17} fill={favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="vehicle-card-content">
        <div className="vehicle-title-row">
          <div>
            <p className="vehicle-brand">{car.brand}</p>
            <h3>{car.model}</h3>
          </div>
          <div className="vehicle-price">
            <strong>{money(car.price_per_day)}</strong>
            <span>/ day</span>
          </div>
        </div>
        <div className="vehicle-specs">
          <span><CarFront size={14} /> Rental vehicle</span>
          <span><CalendarDays size={14} /> Daily rental</span>
          <span><BadgeCheck size={14} /> {car.registration_number}</span>
        </div>
        <div className="vehicle-card-footer">
          <span><BadgeCheck size={15} /> Free cancellation</span>
          <button
            type="button"
            className="card-arrow"
            disabled={!car.is_available}
            onClick={() => onBook(car)}
            aria-label={`Book ${car.model}`}
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </article>
  );
}
