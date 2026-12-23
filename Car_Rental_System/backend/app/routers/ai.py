from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Car
from app.services.llm_service import select_car_ids

router = APIRouter(prefix="/api/ai", tags=["AI assistant"])


class AIChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=1000)
    history: list[str] = Field(default_factory=list, max_length=6)

    @field_validator("message")
    @classmethod
    def require_message_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Message cannot be blank")
        return value

    @field_validator("history")
    @classmethod
    def trim_history(cls, value: list[str]) -> list[str]:
        if any(len(message) > 1000 for message in value):
            raise ValueError("Earlier messages must be no longer than 1000 characters")
        return [message.strip() for message in value if message.strip()]


class RecommendedCar(BaseModel):
    id: int
    brand: str
    model: str
    vehicle_type: str | None
    seating_capacity: int | None
    price_per_day: Decimal
    is_available: bool


class AIChatResponse(BaseModel):
    reply: str
    recommendations: list[RecommendedCar]


@router.post("/chat", response_model=AIChatResponse)
def chat(
    request: AIChatRequest,
    db: Session = Depends(get_db),
) -> AIChatResponse:
    cars = db.query(Car).order_by(Car.id).all()
    available_cars = [car for car in cars if car.is_available]
    if not available_cars:
        return AIChatResponse(
            reply=(
                "There are no vehicles currently marked available. Please check "
                "again later or adjust your trip requirements."
            ),
            recommendations=[],
        )

    selected_ids = select_car_ids(
        request.message,
        request.history,
        available_cars,
    )
    cars_by_id = {car.id: car for car in available_cars}
    recommendations = [
        cars_by_id[car_id]
        for car_id in dict.fromkeys(selected_ids)
        if car_id in cars_by_id
    ]

    if recommendations:
        reply = (
            "Here are the closest matches from our current fleet. The displayed "
            "prices and availability come directly from the vehicle records."
        )
    else:
        reply = (
            "I couldn't find a currently available vehicle that fits those "
            "requirements. Try adjusting your budget, passenger count, or vehicle type."
        )

    return AIChatResponse(
        reply=reply,
        recommendations=[
            RecommendedCar.model_validate(car, from_attributes=True)
            for car in recommendations
        ],
    )
