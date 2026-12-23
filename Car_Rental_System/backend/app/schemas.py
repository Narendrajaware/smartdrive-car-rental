from decimal import Decimal
from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str


class VehicleType(str, Enum):
    HATCHBACK = "hatchback"
    CROSSOVER = "crossover"
    SUV = "suv"
    MPV = "mpv"
    VAN = "van"
    MINIBUS = "minibus"


class CarCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    brand: str = Field(min_length=1, max_length=100)
    model: str = Field(min_length=1, max_length=100)
    vehicle_type: VehicleType
    seating_capacity: int | None = Field(default=None, gt=0, le=60)
    registration_number: str = Field(min_length=1, max_length=50)
    price_per_day: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


class CarUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    brand: str | None = Field(default=None, min_length=1, max_length=100)
    model: str | None = Field(default=None, min_length=1, max_length=100)
    vehicle_type: VehicleType | None = None
    seating_capacity: int | None = Field(default=None, gt=0, le=60)
    registration_number: str | None = Field(default=None, min_length=1, max_length=50)
    price_per_day: Decimal | None = Field(
        default=None, gt=0, max_digits=10, decimal_places=2
    )
    is_available: bool | None = None


class CarResponse(BaseModel):
    id: int
    brand: str
    model: str
    vehicle_type: VehicleType | None
    seating_capacity: int | None
    registration_number: str
    price_per_day: Decimal
    is_available: bool

    model_config = ConfigDict(from_attributes=True)


class BookingCreate(BaseModel):
    car_id: int = Field(gt=0)
    start_date: date
    end_date: date


class BookingResponse(BaseModel):
    id: int
    car_id: int
    user_id: int
    start_date: date
    end_date: date
    total_price: Decimal
    status: str

    model_config = ConfigDict(from_attributes=True)


class PaymentMethod(str, Enum):
    CARD = "card"
    UPI = "upi"
    NET_BANKING = "net_banking"
    WALLET = "wallet"
    CASH = "cash"


class PaymentStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"


class PaymentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    booking_id: int = Field(gt=0)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    currency: str = Field(default="INR", pattern=r"^[A-Z]{3}$")
    payment_method: PaymentMethod
    provider_reference: str | None = Field(default=None, max_length=150)


class PaymentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: PaymentStatus
    provider_reference: str | None = Field(default=None, max_length=150)


class PaymentResponse(BaseModel):
    id: int
    booking_id: int
    amount: Decimal
    currency: str
    payment_method: PaymentMethod
    status: PaymentStatus
    provider_reference: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)