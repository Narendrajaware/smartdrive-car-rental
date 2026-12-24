# SmartDrive Car Rental System

SmartDrive is a React and TypeScript car-rental frontend backed by a FastAPI
application and PostgreSQL. It includes JWT authentication, user and admin
roles, vehicle management, date-based bookings, and an optional AI vehicle
recommendation endpoint.

## Requirements

- Python 3.10 or newer
- PostgreSQL
- Node.js and npm

## Backend setup

From the project root on Windows, create the root virtual environment and
install the backend dependencies:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r .\backend\requirements-dev.txt
Copy-Item .\backend\.env.example .\backend\.env
```

Configure PostgreSQL, a unique `SECRET_KEY`, and any other required values in
`backend\.env`. Keep this file private and never place the OpenAI API key in
the frontend environment. If the PostgreSQL password contains URL-reserved
characters such as `@`, URL-encode them in `DATABASE_URL` (for example, `@`
becomes `%40`).

Create a PostgreSQL database named `car_rental_db`, then run migrations and the
API from the backend directory:

```powershell
Set-Location .\backend
alembic upgrade head
uvicorn app.main:app --reload
```

The API and docs are available at `http://127.0.0.1:8000` and
`http://127.0.0.1:8000/docs`. The API seeds the initial fleet on startup
without overwriting existing vehicle prices or availability.

If upgrading a database created by the earlier app version, whose `users`,
`cars`, and `bookings` tables already exist, mark that schema as the baseline
before applying later migrations:

```powershell
alembic stamp 0001_initial
alembic upgrade head
```

Only stamp databases that already contain those tables. New databases should
use `alembic upgrade head` directly. Create future migrations from `backend\`:

```powershell
alembic revision --autogenerate -m "describe the schema change"
alembic upgrade head
```

## Frontend setup

In another PowerShell window, from the project root:

```powershell
Set-Location .\frontend
npm.cmd install
npm.cmd run dev
```

Vite runs at `http://127.0.0.1:5173` and proxies API and car-image requests to
`http://127.0.0.1:8000`. To use another backend port:

```powershell
$env:VITE_API_TARGET = "http://127.0.0.1:8001"
npm.cmd run dev
```

To build the production frontend, run `npm.cmd run build` in `frontend\`.
FastAPI serves the generated `frontend\dist` app and its client-side routes
when the build exists.

## Deploy publicly (Render + Neon)

The root `Dockerfile` builds the frontend and runs it with the FastAPI backend
as one service. `render.yaml` configures a free Render web service in
Singapore; it does not create a database.

1. Create a PostgreSQL project in Neon, preferably in Singapore, and copy its
   connection string with SSL enabled.
2. Push this repository to GitHub, then create a Blueprint in the Render
   Dashboard from that repository.
3. Set `DATABASE_URL` to the Neon connection string and `GEMINI_API_KEY` in
   the Render service's environment settings. Render generates `SECRET_KEY`.
   Keep these values in the hosting dashboard, never in Git.
4. Open the public `onrender.com` URL shown after the deployment succeeds.

Render's free web service can spin down when idle, so the first visit afterward
may take about a minute. Check the current Render and Neon free-tier limits
before using this setup for important or production data.

## Features

- Responsive homepage, fleet search and filters, and vehicle cards
- Registration, login, and JWT-backed user/admin authorization
- Customer booking dashboard and protected admin fleet management
- PostgreSQL models, relationships, and Alembic migrations
- Optional AI recommendations based only on vehicles currently in the database

The floating AI assistant uses `POST /api/ai/chat` and Gemini by default. Create
a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey), then
set `GEMINI_API_KEY` in `backend\.env`. `GEMINI_MODEL` defaults to
`gemini-helium`. Keep the key backend-only; never add it to a frontend/Vite
environment file. To use OpenAI instead, set `AI_PROVIDER=openai` and configure
`OPENAI_API_KEY` and optionally `OPENAI_MODEL`.

The assistant selects vehicle IDs from the available database inventory;
displayed prices, vehicle details, and availability come from those records.
Date-specific booking availability is not checked. Missing or rejected keys
return a configuration-specific `503`; provider quota or rate limits are
surfaced without inventing recommendations.

## API overview

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/` | Public |
| `POST` | `/auth/register` | Public |
| `POST` | `/auth/login` | Public |
| `GET` | `/auth/me` | Authenticated |
| `GET` | `/cars/` | Public |
| `GET` | `/cars/{car_id}` | Public |
| `POST` | `/cars/` | Admin |
| `PUT` | `/cars/{car_id}` | Admin |
| `DELETE` | `/cars/{car_id}` | Admin; vehicles with booking history are protected |
| `POST` | `/api/ai/chat` | Public; requires the configured Gemini or OpenAI backend key when vehicles are available |
| `POST` | `/bookings/` | Authenticated |
| `GET` | `/bookings/my-bookings` | Authenticated |
| `PATCH` | `/bookings/{booking_id}/cancel` | Booking owner |

Payment records are modeled against bookings and have validated schemas, but
payment-processing endpoints and payment-provider integrations are not enabled.
Registration creates regular users only. To promote a trusted account to admin
during local setup, run this against the configured database:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

Passwords use Argon2id hashing. JWTs use a configured HS256/HS384/HS512
algorithm, require a random signing key of at least 32/48/64 bytes respectively,
and expire after `ACCESS_TOKEN_EXPIRE_MINUTES`. Missing, invalid, expired, or
unknown-user tokens return `401`; authenticated users without the admin role
receive `403` on admin-only routes.

Booking end dates are exclusive: a booking from January 10 through January 13
costs three days. Cancelled bookings no longer block those dates. Booking
creation locks the vehicle row on databases that support row-level locking to
reduce concurrent double-booking.

## Tests

The backend tests use a temporary SQLite database and do not connect to your
configured PostgreSQL database. Run them from `backend\` with the root virtual
environment active:

```powershell
python -m unittest discover -s tests -v
```

Run the frontend typecheck and production build from `frontend\`:

```powershell
npm.cmd run build
```
