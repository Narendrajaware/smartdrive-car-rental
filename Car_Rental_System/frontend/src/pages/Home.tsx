import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CarFront, Check, CircleHelp, MapPin, ShieldCheck, Sparkles, Tag, X } from "lucide-react";
import { createBooking, type Car } from "../services/api";
import { BookingModal } from "../components/BookingModal";
import { CarPhoto } from "../components/CarPhoto";
import { EmptyState } from "../components/common";
import { SearchBar } from "../components/SearchBar";
import { VehicleCard } from "../components/VehicleCard";
import { useAuth } from "../state/AuthContext";
import { useFleet } from "../hooks/useFleet";

export default function Home() {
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
  const [notice, setNotice] = useState("");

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
      navigate("/login", { state: { from: "/", message: "Sign in to reserve your car." } });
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
      setNotice("Your booking is confirmed. See you on the road!");
      window.setTimeout(() => setNotice(""), 5000);
    } catch (reason) {
      setBookingError(reason instanceof Error ? reason.message : "Booking could not be completed.");
    } finally {
      setBookingLoading(false);
    }
  };

  const featuredCar = cars.find((car) => car.is_available) ?? cars[0];

  return (
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow"><span className="eyebrow-dot" /> DRIVE YOUR OWN WAY</p>
          <h1>Find the right car.<br /><span>Make a day of it.</span></h1>
          <p className="hero-description">
            From quick city trips to long weekends away, your next great drive starts here.
          </p>
          <div className="hero-buttons">
            <a className="button button-lime" href="#fleet">Explore the fleet <ArrowRight size={17} /></a>
            <div className="hero-trust"><ShieldCheck size={17} /><span>Simple, upfront vehicle booking</span></div>
          </div>
          <div className="hero-highlights">
            <span><Check size={15} /> Transparent pricing</span>
            <span><Check size={15} /> Easy booking</span>
            <span><Check size={15} /> Cars for every trip</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-visual-glow" />
          {featuredCar ? <CarPhoto car={featuredCar} className="hero-car-photo" /> : <div className="hero-car-placeholder">SMARTDRIVE</div>}
          <div className="hero-float-card">
            <span className="float-icon"><Sparkles size={16} /></span>
            <span><strong>Find your next ride</strong><small>20+ cars, one easy place</small></span>
            <ArrowUpRight size={17} />
          </div>
          <div className="hero-visual-label"><span>FEATURED RIDE</span><strong>{featuredCar ? `${featuredCar.brand} ${featuredCar.model}` : "Your next car"}</strong></div>
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
        </div>
        <div className="hero-stats">
          <div><strong>{cars.length}</strong><small>cars in the fleet</small></div>
          <div><strong>{cars.filter((car) => car.is_available).length}</strong><small>available right now</small></div>
          <div><strong>{brands.length > 0 ? brands.length - 1 : 0}</strong><small>brands to explore</small></div>
        </div>
      </section>

      <section className="fleet-section" id="fleet">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE SMARTDRIVE COLLECTION</p>
            <h2>Choose your kind of drive<span>.</span></h2>
            <p className="section-description">A car for every plan. Pick the one that feels right.</p>
          </div>
          <a className="text-link" href="#fleet">View all vehicles <ArrowRight size={16} /></a>
        </div>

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
          <div className="load-error"><CircleHelp size={21} /><span>{error}</span><button type="button" onClick={() => void refresh()}>Try again</button></div>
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

      <section className="why-section">
        <div className="why-heading"><p className="eyebrow">A BETTER WAY TO GET THERE</p><h2>Good cars. Good plans.<br /><span>Good to go.</span></h2></div>
        <div className="why-grid">
          <article><span className="why-icon"><Tag size={20} /></span><h3>Clear from the start</h3><p>Know what you’ll pay upfront. No surprise add-ons at checkout.</p></article>
          <article><span className="why-icon"><ShieldCheck size={20} /></span><h3>Book with confidence</h3><p>Simple reservations and a fleet that’s ready when you are.</p></article>
          <article><span className="why-icon"><MapPin size={20} /></span><h3>Made for your plans</h3><p>Compact city cars, roomy SUVs, or a ride for the whole crew.</p></article>
        </div>
      </section>

      <section className="cta-section">
        <div><p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p><h2>Where will the road take you?</h2><p>Find your ride and make the most of the miles ahead.</p></div>
        <a className="button button-lime" href="#fleet">Find your car <ArrowRight size={17} /></a>
        <span className="cta-art"><CarFront size={100} strokeWidth={0.8} /></span>
      </section>

      {notice && <div className="toast-message"><Check size={17} />{notice}<button type="button" onClick={() => setNotice("")}><X size={15} /></button></div>}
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
