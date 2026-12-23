import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, BadgeCheck, CarFront, Check, Plus, TrendingUp, X } from "lucide-react";
import { addCar, ApiError, deleteCar, updateCar, type Car, type CarInput } from "../services/api";
import { CarPhoto } from "../components/CarPhoto";
import { EmptyState, money, PageHeading } from "../components/common";
import { MetricCard } from "../components/MetricCard";
import { useFleet } from "../hooks/useFleet";

export default function AdminDashboard() {
  const { cars, setCars, loading, error: fleetError, refresh } = useFleet();
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyCar, setBusyCar] = useState<number | null>(null);
  const [form, setForm] = useState<CarInput>({
    brand: "",
    model: "",
    vehicle_type: "hatchback",
    seating_capacity: 5,
    registration_number: "",
    price_per_day: 2500,
  });

  const availableCount = cars.filter((car) => car.is_available).length;

  const submitCar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const car = await addCar(form);
      setCars((items) => [...items, car]);
      setSuccess(`${car.brand} ${car.model} added to the fleet.`);
      setForm({
        brand: "",
        model: "",
        vehicle_type: "hatchback",
        seating_capacity: 5,
        registration_number: "",
        price_per_day: 2500,
      });
      setFormOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add this vehicle.");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (car: Car) => {
    setBusyCar(car.id);
    setError("");
    try {
      const updated = await updateCar(car.id, !car.is_available);
      setCars((items) => items.map((item) => item.id === car.id ? updated : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update availability.");
    } finally {
      setBusyCar(null);
    }
  };

  const removeCar = async (car: Car) => {
    if (!window.confirm(`Remove ${car.brand} ${car.model} from the fleet?`)) return;
    setBusyCar(car.id);
    setError("");
    try {
      await deleteCar(car.id);
      setCars((items) => items.filter((item) => item.id !== car.id));
      setSuccess(`${car.model} removed from the fleet.`);
    } catch (reason) {
      const message = reason instanceof ApiError && reason.status === 409
        ? "This vehicle has booking history and cannot be removed."
        : reason instanceof Error ? reason.message : "Could not remove this vehicle.";
      setError(message);
    } finally {
      setBusyCar(null);
    }
  };

  return (
    <main className="dashboard-page admin-dashboard">
      <div className="dashboard-top">
        <PageHeading eyebrow="SMARTDRIVE CONTROL ROOM" title="Fleet overview" description="Manage your vehicles and keep the fleet moving." />
        <button className="button button-dark" type="button" onClick={() => setFormOpen(!formOpen)}><Plus size={17} /> Add vehicle</button>
      </div>
      <div className="metric-grid">
        <MetricCard icon={<CarFront size={19} />} label="Total fleet" value={cars.length} detail="Vehicles registered" tint="mint" />
        <MetricCard icon={<BadgeCheck size={19} />} label="Available now" value={availableCount} detail="Ready for reservations" tint="purple" />
        <MetricCard icon={<TrendingUp size={19} />} label="Utilization" value={cars.length ? `${Math.round(((cars.length - availableCount) / cars.length) * 100)}%` : "0%"} detail="Currently marked booked" tint="yellow" />
      </div>

      {formOpen && (
        <section className="dashboard-panel add-vehicle-panel">
          <div className="dashboard-panel-heading"><div><p className="eyebrow">NEW LISTING</p><h2>Add a vehicle</h2></div><button className="icon-quiet" onClick={() => setFormOpen(false)} aria-label="Close form" type="button"><X size={19} /></button></div>
          <form className="vehicle-form" onSubmit={(event) => void submitCar(event)}>
            <label>Brand<input required maxLength={100} value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} placeholder="e.g. Toyota" /></label>
            <label>Model<input required maxLength={100} value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} placeholder="e.g. Innova Crysta" /></label>
            <label>Vehicle type<select required value={form.vehicle_type} onChange={(event) => setForm({ ...form, vehicle_type: event.target.value as CarInput["vehicle_type"] })}><option value="hatchback">Hatchback</option><option value="crossover">Crossover</option><option value="suv">SUV</option><option value="mpv">MPV</option><option value="van">Van</option><option value="minibus">Minibus</option></select></label>
            <label>Seating capacity<input type="number" min="1" max="60" value={form.seating_capacity ?? ""} onChange={(event) => setForm({ ...form, seating_capacity: event.target.value ? Number(event.target.value) : null })} placeholder="Leave blank if unknown" /></label>
            <label>Registration<input required maxLength={50} value={form.registration_number} onChange={(event) => setForm({ ...form, registration_number: event.target.value })} placeholder="e.g. MH12AB1234" /></label>
            <label>Price per day<input required type="number" min="1" step="0.01" value={form.price_per_day} onChange={(event) => setForm({ ...form, price_per_day: Number(event.target.value) })} /></label>
            <button className="button button-dark form-submit" type="submit" disabled={saving}>{saving ? "Adding..." : <>Add to fleet <ArrowRight size={16} /></>}</button>
          </form>
        </section>
      )}
      {(error || fleetError) && <p className="form-error admin-error" role="alert">{error || fleetError}</p>}
      {success && <p className="success-message"><Check size={16} />{success}</p>}

      <section className="dashboard-panel fleet-management-panel">
        <div className="dashboard-panel-heading"><div><p className="eyebrow">YOUR VEHICLES</p><h2>Fleet management</h2></div><button type="button" className="refresh-button" onClick={() => void refresh()}><ArrowDown size={15} /> Refresh</button></div>
        {loading ? <div className="dashboard-loading">Loading your fleet...</div> : cars.length ? (
          <div className="admin-vehicle-list">
            {cars.map((car) => (
              <article className="admin-vehicle-row" key={car.id}>
                <div className="admin-vehicle-thumb"><CarPhoto car={car} /></div>
                <div className="admin-vehicle-main"><span>{car.brand}</span><h3>{car.model}</h3><small>{car.registration_number}</small></div>
                <div className="admin-vehicle-price"><strong>{money(car.price_per_day)}</strong><span>per day</span></div>
                <span className={`admin-status ${car.is_available ? "online" : "offline"}`}><i />{car.is_available ? "Available" : "Unavailable"}</span>
                <div className="admin-row-actions">
                  <button className="button button-outline button-small" type="button" disabled={busyCar === car.id} onClick={() => void toggleAvailability(car)}>{car.is_available ? "Mark unavailable" : "Mark available"}</button>
                  <button className="icon-danger" aria-label={`Delete ${car.model}`} type="button" disabled={busyCar === car.id} onClick={() => void removeCar(car)}><X size={17} /></button>
                </div>
              </article>
            ))}
          </div>
        ) : <EmptyState title="Your fleet is ready for its first car" detail="Add a vehicle to make it available for customers." />}
      </section>
    </main>
  );
}
