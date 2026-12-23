import os
import tempfile
import unittest
import uuid
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

_test_database = Path(tempfile.gettempdir()) / (
    f"car_rental_tests_{uuid.uuid4().hex}.db"
)
_previous_environment = {
    name: os.environ.get(name)
    for name in (
        "DATABASE_URL",
        "SECRET_KEY",
        "ALGORITHM",
        "ACCESS_TOKEN_EXPIRE_MINUTES",
    )
}
os.environ["DATABASE_URL"] = f"sqlite:///{_test_database.as_posix()}"
os.environ["SECRET_KEY"] = "test-only-signing-key-with-32-bytes-minimum"
os.environ["ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import Booking, Car, Payment, User


def tearDownModule():
    engine.dispose()
    for name, value in _previous_environment.items():
        if value is None:
            os.environ.pop(name, None)
        else:
            os.environ[name] = value
    _test_database.unlink(missing_ok=True)


class CarRentalAPITests(unittest.TestCase):
    def setUp(self):
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
        self.client = TestClient(app)

    def register_user(self, email="customer@example.com", **extra):
        payload = {
            "name": "Test Customer",
            "email": email,
            "password": "SafePass123!",
            **extra,
        }
        return self.client.post("/auth/register", json=payload)

    def login(self, email="customer@example.com"):
        response = self.client.post(
            "/auth/login",
            data={"username": email, "password": "SafePass123!"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    def promote_to_admin(self, email):
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == email).first()
            user.role = "admin"
            db.commit()
        finally:
            db.close()
        return self.login(email)

    def add_car(self, headers):
        return self.client.post(
            "/cars/",
            json={
                "brand": "Test",
                "model": "Car",
                "vehicle_type": "suv",
                "seating_capacity": 5,
                "registration_number": "TEST-001",
                "price_per_day": 1500,
            },
            headers=headers,
        )

    def test_payment_validation_and_booking_relationship(self):
        from pydantic import ValidationError

        from app.schemas import PaymentCreate, PaymentResponse

        payment_data = PaymentCreate(
            booking_id=1,
            amount="1200.00",
            payment_method="upi",
        )
        self.assertEqual(payment_data.currency, "INR")
        with self.assertRaises(ValidationError):
            PaymentCreate(booking_id=1, amount="0", payment_method="upi")
        with self.assertRaises(ValidationError):
            PaymentCreate(booking_id=1, amount="10", payment_method="crypto")
        with self.assertRaises(ValidationError):
            PaymentCreate(
                booking_id=1,
                amount="10",
                payment_method="upi",
                currency="inr",
            )

        db = SessionLocal()
        try:
            user = User(
                name="Payment Customer",
                email="payment@example.com",
                hashed_password="test-hash",
            )
            car = Car(
                brand="Test",
                model="Payment Car",
                registration_number="PAY-001",
                price_per_day=Decimal("1200.00"),
            )
            db.add_all([user, car])
            db.flush()
            booking = Booking(
                user_id=user.id,
                car_id=car.id,
                start_date=date.today(),
                end_date=date.today() + timedelta(days=1),
                total_price=Decimal("1200.00"),
            )
            db.add(booking)
            db.flush()
            payment = Payment(
                booking_id=booking.id,
                amount=payment_data.amount,
                currency=payment_data.currency,
                payment_method=payment_data.payment_method.value,
                provider_reference="test-payment-001",
            )
            db.add(payment)
            db.commit()
            db.refresh(payment)

            response = PaymentResponse.model_validate(payment)
            self.assertEqual(response.booking_id, booking.id)
            self.assertEqual(response.status.value, "pending")
            self.assertEqual(len(booking.payments), 1)
        finally:
            db.close()

    def test_dashboard_and_static_assets_are_served(self):
        dashboard = self.client.get("/")
        self.assertEqual(dashboard.status_code, 200)
        self.assertIn("text/html", dashboard.headers["content-type"])
        self.assertIn(b"Explore the fleet", dashboard.content)
        self.assertEqual(self.client.get("/static/styles.css").status_code, 200)
        self.assertEqual(self.client.get("/static/app.js").status_code, 200)

    def test_seed_preserves_existing_vehicle_price_and_availability(self):
        from app.main import seed_cars

        db = SessionLocal()
        try:
            car = Car(
                brand="Seed Brand",
                model="Seed Model",
                vehicle_type=None,
                seating_capacity=None,
                registration_number="SEED-001",
                price_per_day=Decimal("1234.00"),
                is_available=False,
            )
            db.add(car)
            db.commit()
        finally:
            db.close()

        with (
            patch("seed.SEED_CARS", [("Seed Brand", "Seed Model", "SEED-001", "1800")]),
            patch("seed.CAR_SPECS", {"Seed Model": ("mpv", 7)}),
        ):
            seed_cars()

        db = SessionLocal()
        try:
            car = db.query(Car).filter(Car.registration_number == "SEED-001").one()
            self.assertEqual(car.price_per_day, Decimal("1234.00"))
            self.assertFalse(car.is_available)
            self.assertEqual(car.vehicle_type, "mpv")
            self.assertEqual(car.seating_capacity, 7)
        finally:
            db.close()

    def test_ai_chat_returns_only_current_database_recommendations(self):
        db = SessionLocal()
        try:
            car = Car(
                brand="Test",
                model="Family MPV",
                vehicle_type="mpv",
                seating_capacity=7,
                registration_number="AI-001",
                price_per_day=Decimal("2345.67"),
                is_available=True,
            )
            db.add(car)
            db.commit()
            db.refresh(car)
            car_id = car.id
        finally:
            db.close()

        openai_client = MagicMock()
        openai_client.__enter__.return_value = openai_client
        openai_client.chat.completions.create.return_value = SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(
                        content=f'{{"car_ids":[{car_id},999,{car_id}]}}'
                    )
                )
            ]
        )
        with (
            patch("app.services.llm_service.OpenAI", return_value=openai_client) as client_factory,
            patch.dict(
                os.environ,
                {
                    "AI_PROVIDER": "openai",
                    "OPENAI_API_KEY": "test-only-key",
                    "OPENAI_MODEL": "gpt-4o-mini",
                },
            ),
        ):
            response = self.client.post(
                "/api/ai/chat",
                json={
                    "message": "Seven seats, under 2500 per day for a family trip",
                    "history": ["We are travelling together"],
                },
            )

        self.assertEqual(response.status_code, 200, response.text)
        recommendation = response.json()["recommendations"]
        self.assertEqual(len(recommendation), 1)
        self.assertEqual(
            recommendation[0],
            {
                "id": car_id,
                "brand": "Test",
                "model": "Family MPV",
                "vehicle_type": "mpv",
                "seating_capacity": 7,
                "price_per_day": "2345.67",
                "is_available": True,
            },
        )
        client_factory.assert_called_once_with(api_key="test-only-key")
        request = openai_client.chat.completions.create.call_args.kwargs
        self.assertEqual(request["model"], "gpt-4o-mini")
        self.assertIn("Seven seats, under 2500 per day", request["messages"][1]["content"])
        self.assertIn("We are travelling together", request["messages"][1]["content"])
        self.assertIn("'price_per_day': '2345.67'", request["messages"][1]["content"])

        db = SessionLocal()
        try:
            db.query(Car).filter(Car.id == car_id).update({"is_available": False})
            db.commit()
        finally:
            db.close()

        with patch("app.routers.ai.select_car_ids", MagicMock()) as unavailable_selector:
            unavailable = self.client.post(
                "/api/ai/chat",
                json={"message": "Need this vehicle"},
            )
        self.assertEqual(unavailable.status_code, 200, unavailable.text)
        self.assertEqual(unavailable.json()["recommendations"], [])
        unavailable_selector.assert_not_called()

    def test_ai_chat_uses_gemini_with_database_inventory(self):
        db = SessionLocal()
        try:
            car = Car(
                brand="Test",
                model="Gemini MPV",
                vehicle_type="mpv",
                seating_capacity=7,
                registration_number="AI-GEMINI-001",
                price_per_day=Decimal("2345.67"),
                is_available=True,
            )
            db.add(car)
            db.commit()
            db.refresh(car)
            car_id = car.id
        finally:
            db.close()

        gemini_client = MagicMock()
        gemini_client.__enter__.return_value = gemini_client
        gemini_client.interactions.create.return_value.output_text = (
            f'{{"car_ids":[{car_id},999]}}'
        )
        with (
            patch(
                "app.services.llm_service.genai.Client",
                return_value=gemini_client,
            ) as client_factory,
            patch.dict(
                os.environ,
                {
                    "AI_PROVIDER": "gemini",
                    "GEMINI_API_KEY": "test-gemini-key",
                    "GEMINI_MODEL": "gemini-helium",
                },
            ),
        ):
            response = self.client.post(
                "/api/ai/chat",
                json={
                    "message": "Seven seats for a family trip",
                    "history": ["We will travel together"],
                },
            )

        self.assertEqual(response.status_code, 200, response.text)
        recommendation = response.json()["recommendations"]
        self.assertEqual([car["id"] for car in recommendation], [car_id])
        self.assertEqual(recommendation[0]["model"], "Gemini MPV")
        client_factory.assert_called_once_with(api_key="test-gemini-key")
        request = gemini_client.interactions.create.call_args.kwargs
        self.assertEqual(request["model"], "gemini-helium")
        self.assertIn("Seven seats for a family trip", request["input"])
        self.assertIn("We will travel together", request["input"])
        self.assertIn("2345.67", request["input"])
        self.assertEqual(request["response_format"]["mime_type"], "application/json")

    def test_ai_chat_rejects_oversized_messages(self):
        response = self.client.post(
            "/api/ai/chat",
            json={"message": "x" * 1001},
        )
        self.assertEqual(response.status_code, 422)

    def test_ai_chat_requires_backend_key_when_inventory_is_available(self):
        db = SessionLocal()
        try:
            db.add(
                Car(
                    brand="Test",
                    model="Available Car",
                    vehicle_type="hatchback",
                    seating_capacity=5,
                    registration_number="AI-KEY-001",
                    price_per_day=Decimal("1000.00"),
                    is_available=True,
                )
            )
            db.commit()
        finally:
            db.close()

        with patch.dict(
            os.environ,
            {"AI_PROVIDER": "gemini", "GEMINI_API_KEY": ""},
        ):
            response = self.client.post(
                "/api/ai/chat",
                json={"message": "A small car for five"},
            )
        self.assertEqual(response.status_code, 503)
        self.assertIn("GEMINI_API_KEY", response.json()["detail"])

    def test_ai_chat_reports_an_invalid_backend_key(self):
        import httpx
        from openai import AuthenticationError

        db = SessionLocal()
        try:
            db.add(
                Car(
                    brand="Test",
                    model="Available Car",
                    vehicle_type="hatchback",
                    seating_capacity=5,
                    registration_number="AI-INVALID-KEY-001",
                    price_per_day=Decimal("1000.00"),
                    is_available=True,
                )
            )
            db.commit()
        finally:
            db.close()

        openai_client = MagicMock()
        openai_client.__enter__.return_value = openai_client
        openai_client.chat.completions.create.side_effect = AuthenticationError(
            "Invalid API key",
            response=httpx.Response(
                401,
                request=httpx.Request(
                    "POST", "https://api.openai.com/v1/chat/completions"
                ),
            ),
            body={"error": {"code": "invalid_api_key"}},
        )
        with (
            patch("app.services.llm_service.OpenAI", return_value=openai_client),
            patch.dict(
                os.environ,
                {
                    "AI_PROVIDER": "openai",
                    "OPENAI_API_KEY": "invalid-test-key",
                },
            ),
        ):
            response = self.client.post(
                "/api/ai/chat",
                json={"message": "A small car for five"},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("OpenAI rejected", response.json()["detail"])
        self.assertIn("backend/.env", response.json()["detail"])

    def test_ai_chat_reports_exhausted_openai_quota(self):
        import httpx
        from openai import RateLimitError

        db = SessionLocal()
        try:
            db.add(
                Car(
                    brand="Test",
                    model="Available Car",
                    vehicle_type="hatchback",
                    seating_capacity=5,
                    registration_number="AI-QUOTA-001",
                    price_per_day=Decimal("1000.00"),
                    is_available=True,
                )
            )
            db.commit()
        finally:
            db.close()

        openai_client = MagicMock()
        openai_client.__enter__.return_value = openai_client
        openai_client.chat.completions.create.side_effect = RateLimitError(
            "Insufficient quota",
            response=httpx.Response(
                429,
                request=httpx.Request(
                    "POST", "https://api.openai.com/v1/chat/completions"
                ),
            ),
            body={"error": {"code": "insufficient_quota"}},
        )
        with (
            patch("app.services.llm_service.OpenAI", return_value=openai_client),
            patch.dict(
                os.environ,
                {
                    "AI_PROVIDER": "openai",
                    "OPENAI_API_KEY": "test-only-key",
                },
            ),
        ):
            response = self.client.post(
                "/api/ai/chat",
                json={"message": "A small car for five"},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("no credits remaining", response.json()["detail"])

    def test_registration_login_and_public_role_protection(self):
        rejected = self.register_user(role="admin")
        self.assertEqual(rejected.status_code, 422)

        registered = self.register_user()
        self.assertEqual(registered.status_code, 201, registered.text)
        self.assertEqual(registered.json()["role"], "user")
        self.assertNotIn("hashed_password", registered.json())
        self.assertEqual(self.register_user().status_code, 400)
        self.assertIn("Authorization", self.login())

    def test_current_user_and_authentication_failures(self):
        import jwt

        from app.auth import ALGORITHM, SECRET_KEY

        anonymous = self.client.get("/auth/me")
        self.assertEqual(anonymous.status_code, 401)
        self.assertEqual(anonymous.headers["www-authenticate"], "Bearer")

        invalid = self.client.get(
            "/auth/me",
            headers={"Authorization": "Bearer not-a-token"},
        )
        self.assertEqual(invalid.status_code, 401)
        self.assertEqual(invalid.headers["www-authenticate"], "Bearer")

        missing_expiry = jwt.encode(
            {"sub": "1"},
            SECRET_KEY,
            algorithm=ALGORITHM,
        )
        missing_expiry_response = self.client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {missing_expiry}"},
        )
        self.assertEqual(missing_expiry_response.status_code, 401)

        expired_token = jwt.encode(
            {"sub": "1", "exp": 0},
            SECRET_KEY,
            algorithm=ALGORITHM,
        )
        expired_response = self.client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        self.assertEqual(expired_response.status_code, 401)

        self.register_user()
        bad_login = self.client.post(
            "/auth/login",
            data={"username": "customer@example.com", "password": "WrongPass123"},
        )
        self.assertEqual(bad_login.status_code, 401)
        self.assertEqual(bad_login.headers["www-authenticate"], "Bearer")

        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == "customer@example.com").first()
            self.assertTrue(user.hashed_password.startswith("$argon2id$"))
        finally:
            db.close()

        current_user = self.client.get(
            "/auth/me",
            headers=self.login(),
        )
        self.assertEqual(current_user.status_code, 200, current_user.text)
        self.assertEqual(
            current_user.json(),
            {
                "id": 1,
                "name": "Test Customer",
                "email": "customer@example.com",
                "role": "user",
            },
        )
        self.assertNotIn("hashed_password", current_user.json())

    def test_admin_car_management_and_update(self):
        self.register_user()
        customer_headers = self.login()
        self.assertEqual(self.add_car(customer_headers).status_code, 403)

        admin_headers = self.promote_to_admin("customer@example.com")
        created = self.add_car(admin_headers)
        self.assertEqual(created.status_code, 201, created.text)
        car_id = created.json()["id"]

        updated = self.client.put(
            f"/cars/{car_id}",
            json={
                "brand": "Updated",
                "model": "Model",
                "registration_number": "TEST-002",
                "price_per_day": 1800,
            },
            headers=admin_headers,
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["brand"], "Updated")
        self.assertEqual(self.client.get("/cars/").status_code, 200)
        self.assertEqual(self.client.delete(f"/cars/{car_id}", headers=admin_headers).status_code, 200)

    def test_booking_overlap_price_ownership_and_cancellation(self):
        self.register_user()
        customer_headers = self.login()
        self.register_user(email="admin@example.com")
        admin_headers = self.promote_to_admin("admin@example.com")
        car = self.add_car(admin_headers)
        self.assertEqual(car.status_code, 201, car.text)

        start = date.today() + timedelta(days=7)
        booking_data = {
            "car_id": car.json()["id"],
            "start_date": start.isoformat(),
            "end_date": (start + timedelta(days=3)).isoformat(),
        }
        past_booking = {
            **booking_data,
            "start_date": (date.today() - timedelta(days=1)).isoformat(),
            "end_date": date.today().isoformat(),
        }
        self.assertEqual(
            self.client.post(
                "/bookings/", json=past_booking, headers=customer_headers
            ).status_code,
            400,
        )
        zero_day_booking = {
            **booking_data,
            "end_date": booking_data["start_date"],
        }
        self.assertEqual(
            self.client.post(
                "/bookings/", json=zero_day_booking, headers=customer_headers
            ).status_code,
            400,
        )
        booking = self.client.post(
            "/bookings/", json=booking_data, headers=customer_headers
        )
        self.assertEqual(booking.status_code, 201, booking.text)
        self.assertEqual(float(booking.json()["total_price"]), 4500)
        self.assertEqual(
            self.client.post(
                "/bookings/", json=booking_data, headers=customer_headers
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.delete(
                f"/cars/{car.json()['id']}", headers=admin_headers
            ).status_code,
            409,
        )

        booking_id = booking.json()["id"]
        cancelled = self.client.patch(
            f"/bookings/{booking_id}/cancel", headers=customer_headers
        )
        self.assertEqual(cancelled.status_code, 200, cancelled.text)
        self.assertEqual(cancelled.json()["status"], "cancelled")
        self.assertEqual(
            self.client.post(
                "/bookings/", json=booking_data, headers=customer_headers
            ).status_code,
            201,
        )
        adjacent_booking = {
            **booking_data,
            "start_date": booking_data["end_date"],
            "end_date": (start + timedelta(days=5)).isoformat(),
        }
        self.assertEqual(
            self.client.post(
                "/bookings/", json=adjacent_booking, headers=customer_headers
            ).status_code,
            201,
        )
        self.assertEqual(
            len(self.client.get(
                "/bookings/my-bookings", headers=customer_headers
            ).json()),
            3,
        )
