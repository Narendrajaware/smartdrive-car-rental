from sqlalchemy import (
    Column, Integer, String, Boolean,
    Date, DateTime, Numeric, ForeignKey, CheckConstraint, UniqueConstraint, func
)
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String(20), default="user", nullable=False)

    bookings = relationship("Booking", back_populates="user")


class Car(Base):
    __tablename__ = "cars"
    __table_args__ = (
        CheckConstraint("price_per_day > 0", name="positive_car_price"),
    )

    id = Column(Integer, primary_key=True, index=True)
    brand = Column(String(100), nullable=False)
    model = Column(String(100), nullable=False)
    vehicle_type = Column(String(30), nullable=True)
    seating_capacity = Column(Integer, nullable=True)
    registration_number = Column(
        String(50), unique=True, nullable=False
    )
    price_per_day = Column(Numeric(10, 2), nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)

    bookings = relationship("Booking", back_populates="car")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    car_id = Column(Integer, ForeignKey("cars.id"), nullable=False)

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    total_price = Column(Numeric(10, 2), nullable=False)

    status = Column(String(20), default="confirmed", nullable=False)

    user = relationship("User", back_populates="bookings")
    car = relationship("Car", back_populates="bookings")
    payments = relationship("Payment", back_populates="booking")


class Payment(Base):
    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint("amount > 0", name="positive_payment_amount"),
        CheckConstraint("length(currency) = 3", name="three_letter_currency"),
        CheckConstraint(
            "payment_method IN ('card', 'upi', 'net_banking', 'wallet', 'cash')",
            name="valid_payment_method",
        ),
        CheckConstraint(
            "status IN ('pending', 'completed', 'failed', 'refunded')",
            name="valid_payment_status",
        ),
        UniqueConstraint(
            "provider_reference", name="uq_payments_provider_reference"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False, index=True)
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(
        String(3), default="INR", server_default="INR", nullable=False
    )
    payment_method = Column(String(20), nullable=False)
    status = Column(
        String(20), default="pending", server_default="pending", nullable=False
    )
    provider_reference = Column(String(150), nullable=True)
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    booking = relationship("Booking", back_populates="payments")