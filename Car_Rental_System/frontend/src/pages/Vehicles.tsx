import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createBooking, type Car } from "../services/api";
import { BookingModal } from "../components/BookingModal";
import { EmptyState, PageHeading } from "../components/common";
import { SearchBar } from "../components/SearchBar";
import { VehicleCard } from "../components/VehicleCard";
import { useAuth } from "../state/AuthContext";
import { useFleet } from "../hooks/useFleet";

export default function Vehicles() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { cars, loading, error, refresh } = useFleet();
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All brands");
  const [sort, setSort] = useState("recommended");
  const [availableOnly, setAvailableOnly] = useState(true);
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [bookingError, setBookingError] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);

  const brands = useMemo(
    () => ["All brands", ...Array.from(new Set(cars.map((car) => car.brand))).sort()],
    [cars],
  );
  const filteredCars = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visible = cars.filter((car) => {
      const matchesSearch = !query || `${car.brand} ${car.model}`.toLowerCase().includes(query);
      const matchesBrand = brand === "All brands" || car.brand === brand;
      return matchesSearch && matchesBrand && (!availableOnly || car.is_available);
    });
    if (sort === "price-low") visible.sort((a, b) => Number(a.price_per_day) - Number(b.price_per_day));
    if (sort === "price-high") visible.sort((a, b) => Number(b.price_per_day) - Number(a.price_per_day));
    if (sort === "name") visible.sort((a, b) => a.model.localeCompare(b.model));
    return visible;
  }, [cars, search, brand, sort, availableOnly]);

  const openBooking = (car: Car) => {
    if (!user) {
      navigate("/login", { state: { from: "/vehicles", message: "Sign in to reserve your car." } });
      return;
    }
    setBookingError("");
    setSelectedCar(car);
  };
  const confirmBooking = async (start: string, end: string) => {
    if (!selectedCar) return;
    setBookingLoading(true);
    setBookingError("");
    try {
      await createBooking(selectedCar.id, start, end);
      setSelectedCar(null);
      navigate("/bookings");
    } catch (reason) {
      setBookingError(reason instanceof Error ? reason.message : "Booking could not be completed.");
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <main className="dashboard-page">
      <PageHeading
        eyebrow="THE SMARTDRIVE COLLECTION"
        title="Explore the fleet"
        description="Find a vehicle that fits your plans, passenger count, and budget."
      />
      <section className="fleet-section">
        <SearchBar
          brands={brands}
          brand={brand}
          onBrandChange={setBrand}
          search={search}
          onSearchChange={setSearch}
          sort={sort}
          onSortChange={setSort}
          availableOnly={availableOnly}
          onAvailableOnlyChange={setAvailableOnly}
          resultCount={filteredCars.length}
          loading={loading}
        />
        {error ? (
          <div className="load-error">
            <span>{error}</span>
            <button type="button" onClick={() => void refresh()}>Try again</button>
          </div>
        ) : loading ? (
          <div className="vehicle-grid">{[1, 2, 3].map((item) => <div key={item} className="vehicle-skeleton" />)}</div>
        ) : filteredCars.length ? (
          <div className="vehicle-grid">
            {filteredCars.map((car) => <VehicleCard key={car.id} car={car} onBook={openBooking} />)}
          </div>
        ) : (
          <EmptyState title="No cars found" detail="Try changing your search or clearing the filters." />
        )}
      </section>
      {selectedCar && (
        <BookingModal
          car={selectedCar}
          onClose={() => setSelectedCar(null)}
          onConfirm={(start, end) => void confirmBooking(start, end)}
          loading={bookingLoading}
          error={bookingError}
        />
      )}
    </main>
  );
}
