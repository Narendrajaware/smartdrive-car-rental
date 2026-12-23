import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, CalendarDays, Plus, Sparkles, TrendingUp } from "lucide-react";
import { cancelBooking, getCars, getMyBookings, type Booking, type Car } from "../services/api";
import { CarPhoto } from "../components/CarPhoto";
import { EmptyState, money, PageHeading } from "../components/common";
import { MetricCard } from "../components/MetricCard";
import { useAuth } from "../state/AuthContext";

function BookingRow({
  booking,
  car,
  onCancel,
  cancelling,
}: {
  booking: Booking;
  car?: Car;
  onCancel: (id: number) => void;
  cancelling: boolean;
}) {
  const cancelled = booking.status === "cancelled";
  return (
    <article className="booking-row">
      <div className="booking-car-thumb">{car && <CarPhoto car={car} />}</div>
      <div className="booking-car-info"><span className="booking-ref">BOOKING #{String(booking.id).padStart(4, "0")}</span><h3>{car ? `${car.brand} ${car.model}` : "Vehicle"}</h3><p><CalendarDays size={14} /> {dateLabel(booking.start_date)} – {dateLabel(booking.end_date)}</p></div>
      <div className="booking-amount"><strong>{money(booking.total_price)}</strong><span>{booking.status}</span></div>
      {!cancelled && <button className="button button-outline button-small" disabled={cancelling} onClick={() => onCancel(booking.id)} type="button">{cancelling ? "Cancelling..." : "Cancel"}</button>}
    </article>
  );
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState<number | null>(null);

  const refresh = async () => {
    setLoading(true);
    setError("");
    try {
      const [myBookings, fleet] = await Promise.all([getMyBookings(), getCars()]);
      setBookings(myBookings);
      setCars(fleet);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleCancel = async (id: number) => {
    setCancelling(id);
    setError("");
    try {
      const updated = await cancelBooking(id);
      setBookings((items) => items.map((item) => item.id === id ? updated : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not cancel this booking.");
    } finally {
      setCancelling(null);
    }
  };

  const active = bookings.filter((booking) => booking.status !== "cancelled");
  const totalSpent = active.reduce((sum, booking) => sum + Number(booking.total_price), 0);
  const carById = new Map(cars.map((car) => [car.id, car]));

  return (
    <main className="dashboard-page">
      <div className="dashboard-top">
        <PageHeading eyebrow="YOUR SMARTDRIVE" title={`Hey, ${user?.email.split("@")[0]} 👋`} description="Here’s your personal space for all things road trip." />
        <Link to="/#fleet" className="button button-dark"><Plus size={17} /> Book a car</Link>
      </div>
      <div className="metric-grid">
        <MetricCard icon={<CalendarDays size={19} />} label="Upcoming trips" value={active.length} detail="Confirmed bookings" tint="mint" />
        <MetricCard icon={<TrendingUp size={19} />} label="Total trip spend" value={money(totalSpent)} detail="Across active bookings" tint="purple" />
        <MetricCard icon={<BadgeCheck size={19} />} label="Member status" value="Verified" detail="Ready for the road" tint="yellow" />
      </div>
      <section className="dashboard-panel">
        <div className="dashboard-panel-heading"><div><p className="eyebrow">YOUR PLANS</p><h2>Bookings & trips</h2></div><span className="count-chip">{bookings.length} total</span></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <div className="dashboard-loading">Loading your trips...</div> : bookings.length ? (
          <div className="booking-list">{[...bookings].sort((a, b) => b.id - a.id).map((booking) => (
            <BookingRow key={booking.id} booking={booking} car={carById.get(booking.car_id)} onCancel={(id) => void handleCancel(id)} cancelling={cancelling === booking.id} />
          ))}</div>
        ) : (
          <EmptyState title="Your next trip is waiting" detail="Book a car and your upcoming drives will show up here." />
        )}
      </section>
      <section className="dashboard-tip"><span><Sparkles size={20} /></span><div><h3>Planning something special?</h3><p>Browse the fleet to find the perfect ride for your next adventure.</p></div><Link to="/#fleet">Explore cars <ArrowRight size={16} /></Link></section>
    </main>
  );
}
