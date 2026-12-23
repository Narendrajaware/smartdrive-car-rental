export interface Car {
  id: number;
  brand: string;
  model: string;
  vehicle_type: VehicleType | null;
  seating_capacity: number | null;
  registration_number: string;
  price_per_day: string;
  is_available: boolean;
}

export type VehicleType =
  | "hatchback"
  | "crossover"
  | "suv"
  | "mpv"
  | "van"
  | "minibus";

export interface AIRecommendedCar {
  id: number;
  brand: string;
  model: string;
  vehicle_type: VehicleType | null;
  seating_capacity: number | null;
  price_per_day: string;
  is_available: boolean;
}

export interface AIChatResponse {
  reply: string;
  recommendations: AIRecommendedCar[];
}

export interface Booking {
  id: number;
  car_id: number;
  user_id: number;
  start_date: string;
  end_date: string;
  total_price: string;
  status: string;
}

export interface CarInput {
  brand: string;
  model: string;
  vehicle_type: VehicleType;
  seating_capacity: number | null;
  registration_number: string;
  price_per_day: number;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let accessToken: string | null = localStorage.getItem("smartdrive_token");

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !(options.body instanceof URLSearchParams)
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const body = payload as { detail?: string | { msg: string }[] } | null;
    const detail = body?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(", ")
      : detail || `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

export const getCars = () => apiRequest<Car[]>("/cars/");
export const chatWithAI = (message: string, history: string[]) =>
  apiRequest<AIChatResponse>("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message, history }),
  });
export const getMyBookings = () =>
  apiRequest<Booking[]>("/bookings/my-bookings");

export async function login(email: string, password: string) {
  const body = new URLSearchParams({ username: email, password });
  return apiRequest<{ access_token: string; token_type: string }>(
    "/auth/login",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
  );
}

export async function register(name: string, email: string, password: string) {
  return apiRequest<{ id: number; name: string; email: string; role: string }>(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    },
  );
}

export const addCar = (car: CarInput) =>
  apiRequest<Car>("/cars/", { method: "POST", body: JSON.stringify(car) });

export const updateCar = (carId: number, isAvailable: boolean) =>
  apiRequest<Car>(`/cars/${carId}`, {
    method: "PUT",
    body: JSON.stringify({
      is_available: isAvailable,
    }),
  });

export const deleteCar = (id: number) =>
  apiRequest<{ message: string }>(`/cars/${id}`, { method: "DELETE" });

export const createBooking = (carId: number, startDate: string, endDate: string) =>
  apiRequest<Booking>("/bookings/", {
    method: "POST",
    body: JSON.stringify({
      car_id: carId,
      start_date: startDate,
      end_date: endDate,
    }),
  });

export const cancelBooking = (id: number) =>
  apiRequest<Booking>(`/bookings/${id}/cancel`, { method: "PATCH" });
