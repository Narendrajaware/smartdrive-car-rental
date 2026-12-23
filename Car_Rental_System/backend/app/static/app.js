const state = {
  cars: [],
  bookings: [],
  selectedCarId: null,
  activeBrand: "All",
  search: "",
  maxPrice: null,
  sort: "recommended",
  token: sessionStorage.getItem("ridehub_token"),
  email: sessionStorage.getItem("ridehub_email"),
  authMode: "login",
  favorites: readFavorites(),
};

const palette = ["#f1cb35", "#5278d8", "#df5861", "#45a982", "#8393a8", "#e7a54c"];
const $ = (selector) => document.querySelector(selector);
const carGrid = $("#carGrid");
const authDialog = $("#authDialog");
let illustrationCount = 0;

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem("ridehub_favorites") || "[]");
    return new Set(saved.map(String));
  } catch {
    return new Set();
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function carColor(car) {
  const number = Number(car?.id) || 0;
  return palette[number % palette.length];
}

function carIllustration(color) {
  illustrationCount += 1;
  const illustrationId = `ridehub-art-${illustrationCount}`;
  return `<svg viewBox="0 0 520 230" role="presentation" focusable="false">
    <defs>
      <linearGradient id="body-${illustrationId}" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="${color}" />
        <stop offset="1" stop-color="${color}" stop-opacity=".76" />
      </linearGradient>
      <linearGradient id="glass-${illustrationId}" x1="0" x2="1">
        <stop offset="0" stop-color="#273650" />
        <stop offset="1" stop-color="#71809a" />
      </linearGradient>
    </defs>
    <ellipse cx="273" cy="192" rx="190" ry="15" fill="#26324a" opacity=".14"/>
    <path d="M75 151c8-20 23-33 48-39l51-13 39-48c8-10 19-16 32-16h91c16 0 29 7 39 20l39 49 34 12c18 6 28 20 29 40l2 20c1 10-7 18-17 18h-24a41 41 0 0 0-81 0H190a41 41 0 0 0-81 0H82c-11 0-19-9-18-20l3-10c1-5 4-10 8-13Z" fill="url(#body-${illustrationId})" stroke="#29364f" stroke-opacity=".16" stroke-width="4"/>
    <path d="m187 96 37-45c5-6 12-10 20-10h34v58H187Zm103-55h44c10 0 19 5 25 13l33 42H290V41Z" fill="url(#glass-${illustrationId})" stroke="#e8efff" stroke-opacity=".55" stroke-width="3"/>
    <path d="M288 42v58" stroke="#e8efff" stroke-opacity=".52" stroke-width="3"/>
    <path d="M83 146h31m324 0h27" stroke="#fff4cc" stroke-linecap="round" stroke-width="8"/>
    <path d="M68 162h17m394 0h15" stroke="#26334b" stroke-linecap="round" stroke-width="5"/>
    <circle cx="149" cy="177" r="31" fill="#202a3c"/>
    <circle cx="149" cy="177" r="17" fill="#b9c3d2"/>
    <circle cx="149" cy="177" r="8" fill="#657286"/>
    <circle cx="388" cy="177" r="31" fill="#202a3c"/>
    <circle cx="388" cy="177" r="17" fill="#b9c3d2"/>
    <circle cx="388" cy="177" r="8" fill="#657286"/>
    <path d="M102 129h17m307 0h20" stroke="#fff" stroke-linecap="round" stroke-width="3" opacity=".6"/>
  </svg>`;
}

function carImage(car, color) {
  const modelFiles = {
    swift: "swift",
    fronx: "fronx",
    fortuner: "fortuner",
    "innova crysta": "innova-crysta",
    nexon: "nexon",
    creta: "creta",
    "scorpio-n": "scorpio-n",
    punch: "punch",
    ertiga: "ertiga",
    baleno: "baleno",
    "innova hycross": "innova-hycross",
    carens: "kia-carens",
    "bolero neo": "bolero-neo",
    xuv700: "xuv700",
    "traveller 12 seater": "traveller-12-seater",
    urbania: "force-urbania",
    "tempo traveller": "tempo-traveller",
    winger: "tata-winger",
    starbus: "tata-starbus",
    "mini bus": "mini-bus",
  };
  const fileName = modelFiles[String(car?.model || "").toLowerCase()];
  if (!fileName) return carIllustration(color);
  const photoExtensions = {
    "innova-crysta": "png",
    ertiga: "png",
    "tata-starbus": "png",
    xuv700: "png",
    "traveller-12-seater": "png",
  };
  const hasJpgPhoto = [
    "swift", "fronx", "fortuner", "nexon", "creta", "scorpio-n", "punch", "baleno",
    "innova-hycross", "kia-carens", "bolero-neo", "xuv700", "traveller-12-seater",
    "force-urbania", "tempo-traveller", "tata-winger", "tata-starbus", "mini-bus",
  ].includes(fileName);
  const extension = photoExtensions[fileName] || (hasJpgPhoto ? "jpg" : "svg");
  const photoPath = `/static/cars/${fileName}.${extension}`;
  return `<img class="car-photo" src="${photoPath}"
    alt="${escapeHtml(car.brand)} ${escapeHtml(car.model)}"
    onerror="this.onerror=null;this.src='/static/cars/${fileName}.svg'">`;
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const requestOptions = { ...options, headers };
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);

  if (
    requestOptions.body &&
    typeof requestOptions.body === "object" &&
    !(requestOptions.body instanceof URLSearchParams) &&
    !(requestOptions.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
    requestOptions.body = JSON.stringify(requestOptions.body);
  }

  const response = await fetch(path, requestOptions);
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const detail = payload?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(", ")
      : detail || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function showToast(message, kind = "success") {
  const toast = document.createElement("div");
  toast.className = `toast${kind === "error" ? " error" : ""}`;
  toast.textContent = message;
  $("#toastRegion").append(toast);
  window.setTimeout(() => toast.remove(), 3400);
}

function showNotice(element, message = "") {
  element.textContent = message;
}

function tokenClaims() {
  if (!state.token) return {};
  try {
    const encoded = state.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(encoded));
  } catch {
    return {};
  }
}

function updateAuthUi() {
  const signedIn = Boolean(state.token);
  const claims = tokenClaims();
  $("#loginButton").hidden = signedIn;
  $("#logoutButton").hidden = !signedIn;
  $("#userGreeting").hidden = !signedIn;
  $("#userGreeting").textContent = signedIn
    ? `Hi, ${(state.email || "driver").split("@")[0]}`
    : "";
  $("#adminPanel").hidden = claims.role !== "admin";
  $("#bookingHint").textContent = signedIn
    ? "Your booking is confirmed after the request succeeds."
    : "Sign in is required to confirm a reservation.";
  $("#bookButton").textContent = signedIn ? "Continue to book →" : "Sign in to book →";
}

function currentCar() {
  return state.cars.find((car) => Number(car.id) === Number(state.selectedCarId));
}

function getVisibleCars() {
  let cars = state.cars.filter((car) => {
    const brandMatches = state.activeBrand === "All" || car.brand === state.activeBrand;
    const text = `${car.brand} ${car.model} ${car.registration_number}`.toLowerCase();
    const searchMatches = !state.search || text.includes(state.search.toLowerCase());
    const priceMatches = state.maxPrice === null || Number(car.price_per_day) <= state.maxPrice;
    return brandMatches && searchMatches && priceMatches;
  });

  cars = [...cars];
  if (state.sort === "price-low") cars.sort((a, b) => Number(a.price_per_day) - Number(b.price_per_day));
  if (state.sort === "price-high") cars.sort((a, b) => Number(b.price_per_day) - Number(a.price_per_day));
  if (state.sort === "brand") cars.sort((a, b) => a.brand.localeCompare(b.brand));
  if (state.sort === "recommended") {
    cars.sort((a, b) => Number(Boolean(b.is_available)) - Number(Boolean(a.is_available)));
  }
  return cars;
}

function renderBrandFilters() {
  const brands = [...new Set(state.cars.map((car) => car.brand))].sort((a, b) => a.localeCompare(b));
  if (state.activeBrand !== "All" && !brands.includes(state.activeBrand)) state.activeBrand = "All";
  $("#brandFilters").innerHTML = ["All", ...brands].map((brand) => `
    <button class="filter-chip${brand === state.activeBrand ? " active" : ""}" type="button" data-brand="${escapeHtml(brand)}">
      ${escapeHtml(brand)}
    </button>
  `).join("");
}

function renderCarCard(car) {
  const selected = Number(car.id) === Number(state.selectedCarId);
  const favorite = state.favorites.has(String(car.id));
  const available = Boolean(car.is_available);
  return `
    <article class="car-card${selected ? " selected" : ""}">
      <div class="car-art">
        ${carImage(car, carColor(car))}
        <button class="favorite-button${favorite ? " active" : ""}" type="button"
          data-favorite="${Number(car.id)}" aria-label="${favorite ? "Remove from" : "Add to"} favourites"
          aria-pressed="${favorite}">${favorite ? "♥" : "♡"}</button>
      </div>
      <div class="car-card-body">
        <div class="car-card-heading">
          <div class="car-card-title">
            <h3>${escapeHtml(car.model)}</h3>
            <p class="car-brand">${escapeHtml(car.brand)} · ${escapeHtml(car.registration_number)}</p>
          </div>
          <div class="car-price">${formatMoney(car.price_per_day)}<small>per day</small></div>
        </div>
        <div class="car-meta">
          <span>🚘 Personal rental</span>
          <span class="availability${available ? "" : " unavailable"}"><i class="availability-dot"></i>${available ? "Available" : "Unavailable"}</span>
        </div>
        <button class="select-car-button" type="button" data-select-car="${Number(car.id)}" ${available ? "" : "disabled"}>
          ${available ? (selected ? "Selected for booking ✓" : "Choose this car →") : "Currently unavailable"}
        </button>
      </div>
    </article>
  `;
}

function renderCars() {
  renderBrandFilters();
  const cars = getVisibleCars();
  $("#resultCount").textContent = `${cars.length} ${cars.length === 1 ? "car" : "cars"}`;
  if (!cars.length) {
    const message = state.cars.length
      ? "No cars match those filters. Try a different search."
      : "No cars have been added to the fleet yet.";
    carGrid.innerHTML = `<div class="empty-state"><span class="empty-icon" aria-hidden="true">⌕</span><strong>${message}</strong><span>Clear the search or check back later.</span></div>`;
    return;
  }
  carGrid.innerHTML = cars.map(renderCarCard).join("");
}

function renderFeaturedCar() {
  const car = currentCar() || state.cars.find((item) => item.is_available);
  if (!car) {
    $("#featuredName").textContent = state.cars.length ? "No available cars" : "Your next car";
    $("#featuredPrice").textContent = "Browse the fleet to get started";
    $("#heroCarArt").innerHTML = carIllustration("#9aa9cf");
    return;
  }
  $("#featuredName").textContent = `${car.brand} ${car.model}`;
  $("#featuredPrice").textContent = `${formatMoney(car.price_per_day)} / day`;
  $("#heroCarArt").innerHTML = carImage(car, carColor(car));
}

function rentalDays() {
  const start = $("#startDate").value;
  const end = $("#endDate").value;
  if (!start || !end || end <= start) return 0;
  return Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000);
}

function renderBookingQuote() {
  const car = currentCar();
  const days = rentalDays();
  if (!car) {
    $("#selectedCarName").textContent = "Choose a car";
    $("#selectedCarPrice").textContent = "Pick a car from the fleet to start";
    $("#selectedCarArt").innerHTML = "<span aria-hidden=\"true\">🚘</span>";
    $("#quoteDescription").textContent = "Select a car to see your total";
    $("#bookingTotal").textContent = "₹—";
    $("#bookButton").disabled = true;
    return;
  }
  $("#selectedCarName").textContent = `${car.brand} ${car.model}`;
  $("#selectedCarPrice").textContent = `${formatMoney(car.price_per_day)} per day`;
  $("#selectedCarArt").innerHTML = carImage(car, carColor(car));
  $("#quoteDescription").textContent = days
    ? `${days} rental ${days === 1 ? "day" : "days"}`
    : "Choose a return date after pick-up";
  $("#bookingTotal").textContent = days
    ? formatMoney(Number(car.price_per_day) * days)
    : "₹—";
  $("#bookButton").disabled = !car.is_available || days < 1;
}

function renderStats() {
  const available = state.cars.filter((car) => car.is_available).length;
  $("#availableCount").textContent = String(available);
  $("#heroAvailability").textContent = `${available} ${available === 1 ? "car" : "cars"} ready to book`;
  $("#bookingCount").textContent = state.token ? String(state.bookings.length) : "—";
  $("#bookingCountNote").textContent = state.token
    ? "Your reservations"
    : "Sign in to see bookings";
  const total = state.bookings
    .filter((booking) => booking.status !== "cancelled")
    .reduce((sum, booking) => sum + Number(booking.total_price), 0);
  $("#rentalTotal").textContent = state.token ? formatMoney(total) : "—";
}

function renderBookings() {
  const list = $("#rentalsList");
  if (!state.token) {
    list.innerHTML = `<div class="empty-rentals"><span class="empty-icon" aria-hidden="true">▤</span><div><strong>Sign in to see your rentals</strong><p>Your reservations and cancellation options appear here.</p></div></div>`;
    return;
  }
  if (!state.bookings.length) {
    list.innerHTML = `<div class="empty-rentals"><span class="empty-icon" aria-hidden="true">✦</span><div><strong>No rentals yet</strong><p>Choose a car and make your first booking.</p></div></div>`;
    return;
  }

  list.innerHTML = [...state.bookings]
    .sort((a, b) => b.start_date.localeCompare(a.start_date))
    .map((booking) => {
      const car = state.cars.find((item) => Number(item.id) === Number(booking.car_id));
      const carName = car ? `${car.brand} ${car.model}` : `Car #${booking.car_id}`;
      const status = String(booking.status || "confirmed").toLowerCase();
      const canCancel = status !== "cancelled";
      return `
        <article class="rental-item">
          <div>
            <p class="rental-title">${escapeHtml(carName)}</p>
            <p class="rental-dates">${formatDate(booking.start_date)} – ${formatDate(booking.end_date)}</p>
          </div>
          <div>
            <p class="rental-price">${formatMoney(booking.total_price)}</p>
            <p class="rental-status${status === "cancelled" ? " cancelled" : ""}">${escapeHtml(status)}</p>
          </div>
          ${canCancel ? `<button class="cancel-booking" type="button" data-cancel-booking="${Number(booking.id)}">Cancel rental</button>` : ""}
        </article>
      `;
    }).join("");
}

function renderDashboard() {
  renderCars();
  renderFeaturedCar();
  renderBookingQuote();
  renderStats();
  renderBookings();
  updateAuthUi();
}

async function loadDashboard() {
  showNotice($("#fleetNotice"));
  try {
    const cars = await request("/cars/");
    state.cars = Array.isArray(cars) ? cars : [];
    if (!state.cars.some((car) => Number(car.id) === Number(state.selectedCarId) && car.is_available)) {
      const firstAvailable = state.cars.find((car) => car.is_available);
      state.selectedCarId = firstAvailable ? firstAvailable.id : null;
    }

    if (state.token) {
      try {
        const bookings = await request("/bookings/my-bookings");
        state.bookings = Array.isArray(bookings) ? bookings : [];
      } catch (error) {
        if (error.status === 401) {
          signOut(false);
          showToast("Your session expired. Please sign in again.", "error");
        } else {
          state.bookings = [];
          showNotice($("#fleetNotice"), `Could not load bookings: ${error.message}`);
        }
      }
    } else {
      state.bookings = [];
    }
    renderDashboard();
  } catch (error) {
    carGrid.innerHTML = `<div class="empty-state"><strong>Could not load the fleet</strong><span>${escapeHtml(error.message)}. Check the API connection and try again.</span><button class="button button-outline" id="retryLoad" type="button">Try again</button></div>`;
    $("#resultCount").textContent = "Unavailable";
    $("#availableCount").textContent = "—";
    $("#heroAvailability").textContent = "Fleet connection unavailable";
    $("#featuredName").textContent = "We couldn't reach the fleet";
    $("#featuredPrice").textContent = "Try refreshing in a moment";
    $("#heroCarArt").innerHTML = carIllustration("#9aa9cf");
    $("#bookingCount").textContent = "—";
    $("#rentalTotal").textContent = "—";
  }
}

function updateDateInputs() {
  const today = localDateString(new Date());
  $("#startDate").min = today;
  if (!$("#startDate").value || $("#startDate").value < today) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    $("#startDate").value = localDateString(tomorrow);
  }
  $("#endDate").min = $("#startDate").value;
  if (!$("#endDate").value || $("#endDate").value <= $("#startDate").value) {
    const nextDay = new Date(`${$("#startDate").value}T00:00:00`);
    nextDay.setDate(nextDay.getDate() + 1);
    $("#endDate").value = localDateString(nextDay);
  }
  renderBookingQuote();
}

function setAuthMode(mode) {
  state.authMode = mode;
  const registering = mode === "register";
  $("#authTitle").textContent = registering ? "Create your account" : "Sign in to RideHub";
  $("#authDescription").textContent = registering
    ? "Create an account to book and manage rentals."
    : "Access your bookings and reserve a car.";
  $("#authSubmit").innerHTML = registering ? "Create account <span aria-hidden=\"true\">→</span>" : "Sign in <span aria-hidden=\"true\">→</span>";
  $("#authSwitchText").textContent = registering ? "Already have an account?" : "New to RideHub?";
  $("#authSwitch").textContent = registering ? "Sign in" : "Create an account";
  $("#nameField").hidden = !registering;
  $("#nameField").querySelector("input").required = registering;
  $("#nameField").querySelector("input").autocomplete = registering ? "name" : "off";
  $("#authForm").elements.password.autocomplete = registering ? "new-password" : "current-password";
  showNotice($("#authNotice"));
}

function openAuth() {
  setAuthMode("login");
  if (!authDialog.open) authDialog.showModal();
  window.setTimeout(() => $("#authForm").elements.email.focus(), 0);
}

function signOut(showMessage = true) {
  state.token = null;
  state.email = null;
  state.bookings = [];
  sessionStorage.removeItem("ridehub_token");
  sessionStorage.removeItem("ridehub_email");
  renderDashboard();
  if (showMessage) showToast("You have signed out.");
}

function filterFromAssistant(query) {
  const match = query.match(/(?:under|below|less than|<=?)\s*₹?\s*([\d,]+)/i);
  state.maxPrice = match ? Number(match[1].replace(/,/g, "")) : null;
  state.search = match
    ? query.replace(match[0], "").replace(/\b(per day|a day|daily)\b/gi, "").trim()
    : query.trim();
  $("#carSearch").value = state.search;
  $("#activeBudget").textContent = state.maxPrice ? `Under ${formatMoney(state.maxPrice)}` : "";
  renderCars();
}

function wireEvents() {
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
      link.classList.add("active");
    });
  });
  $("#loginButton").addEventListener("click", openAuth);
  $("#helpSignIn").addEventListener("click", openAuth);
  $("#logoutButton").addEventListener("click", () => signOut());
  $("#authSwitch").addEventListener("click", () => {
    setAuthMode(state.authMode === "login" ? "register" : "login");
  });
  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("ridehub_theme", next);
  });
  $("#carSearch").addEventListener("input", (event) => {
    state.search = event.target.value.trim();
    state.maxPrice = null;
    $("#activeBudget").textContent = "";
    renderCars();
  });
  $("#sortCars").addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderCars();
  });
  $("#brandFilters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-brand]");
    if (!button) return;
    state.activeBrand = button.dataset.brand;
    renderCars();
  });
  carGrid.addEventListener("click", (event) => {
    const favoriteButton = event.target.closest("[data-favorite]");
    if (favoriteButton) {
      const id = String(favoriteButton.dataset.favorite);
      state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
      localStorage.setItem("ridehub_favorites", JSON.stringify([...state.favorites]));
      renderCars();
      return;
    }
    const selectButton = event.target.closest("[data-select-car]");
    if (selectButton) {
      state.selectedCarId = Number(selectButton.dataset.selectCar);
      renderDashboard();
      $("#bookingTitle").scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (event.target.closest("#retryLoad")) loadDashboard();
  });
  $("#fleetNotice").addEventListener("click", (event) => {
    if (event.target.closest("#retryLoad")) loadDashboard();
  });
  $("#assistantForm").addEventListener("submit", (event) => {
    event.preventDefault();
    filterFromAssistant($("#assistantInput").value);
    $("#fleetTitle").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  document.querySelectorAll(".suggestion-chip").forEach((button) => {
    button.addEventListener("click", () => {
      $("#assistantInput").value = button.dataset.query || "";
      filterFromAssistant(button.dataset.query || "");
    });
  });
  $("#startDate").addEventListener("change", updateDateInputs);
  $("#endDate").addEventListener("change", renderBookingQuote);
  $("#bookingForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    showNotice($("#bookingNotice"));
    if (!state.token) {
      openAuth();
      return;
    }
    const car = currentCar();
    if (!car) return;
    const button = $("#bookButton");
    button.disabled = true;
    try {
      const booking = await request("/bookings/", {
        method: "POST",
        body: {
          car_id: Number(car.id),
          start_date: $("#startDate").value,
          end_date: $("#endDate").value,
        },
      });
      showToast(`Booking confirmed for ${car.brand} ${car.model}.`);
      state.bookings.unshift(booking);
      renderDashboard();
      $("#rentalsTitle").scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (error) {
      showNotice($("#bookingNotice"), error.message);
    } finally {
      renderBookingQuote();
    }
  });
  $("#rentalsList").addEventListener("click", async (event) => {
    const button = event.target.closest("[data-cancel-booking]");
    if (!button) return;
    button.disabled = true;
    try {
      await request(`/bookings/${Number(button.dataset.cancelBooking)}/cancel`, {
        method: "PATCH",
      });
      showToast("Rental cancelled. Those dates are available again.");
      await loadDashboard();
    } catch (error) {
      button.disabled = false;
      showToast(error.message, "error");
    }
  });
  $("#refreshBookings").addEventListener("click", loadDashboard);
  $("#addCarForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    data.price_per_day = Number(data.price_per_day);
    try {
      const car = await request("/cars/", { method: "POST", body: data });
      state.selectedCarId = car.id;
      form.reset();
      showToast(`${car.brand} ${car.model} added to the fleet.`);
      await loadDashboard();
    } catch (error) {
      showToast(error.message, "error");
    }
  });
  $("#authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const email = String(values.email).trim();
    const password = String(values.password);
    const submit = $("#authSubmit");
    submit.disabled = true;
    showNotice($("#authNotice"));
    try {
      if (state.authMode === "register") {
        await request("/auth/register", {
          method: "POST",
          body: { name: String(values.name).trim(), email, password },
        });
      }
      const login = await request("/auth/login", {
        method: "POST",
        body: new URLSearchParams({ username: email, password }),
      });
      state.token = login.access_token;
      state.email = email;
      sessionStorage.setItem("ridehub_token", state.token);
      sessionStorage.setItem("ridehub_email", email);
      authDialog.close();
      form.reset();
      showToast(state.authMode === "register" ? "Account created. You're signed in." : "Welcome back.");
      await loadDashboard();
    } catch (error) {
      showNotice($("#authNotice"), error.message);
    } finally {
      submit.disabled = false;
    }
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "/" &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
    ) {
      event.preventDefault();
      $("#carSearch").focus();
    }
  });
}

function startDashboard() {
  const savedTheme = localStorage.getItem("ridehub_theme");
  if (savedTheme === "dark") document.documentElement.dataset.theme = "dark";
  $("#currentYear").textContent = String(new Date().getFullYear());
  updateDateInputs();
  updateAuthUi();
  wireEvents();
  loadDashboard();
}

startDashboard();
