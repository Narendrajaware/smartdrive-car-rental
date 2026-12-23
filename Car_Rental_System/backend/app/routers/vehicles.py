from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import admin_required
from app.models import Booking, Car
from app.schemas import CarCreate, CarResponse, CarUpdate

router = APIRouter(prefix="/cars", tags=["Cars"])


@router.post(
    "/",
    response_model=CarResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(admin_required)],
)
def add_car(
    data: CarCreate,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(Car)
        .filter(Car.registration_number == data.registration_number)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Car already exists",
        )

    car = Car(**data.model_dump())
    db.add(car)
    db.commit()
    db.refresh(car)
    return car


@router.put(
    "/{car_id}",
    response_model=CarResponse,
    dependencies=[Depends(admin_required)],
)
def update_car(
    car_id: int,
    data: CarUpdate,
    db: Session = Depends(get_db),
):
    car = db.query(Car).filter(Car.id == car_id).first()
    if car is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Car not found",
        )

    if (
        data.registration_number is not None
        and data.registration_number != car.registration_number
    ):
        existing = (
            db.query(Car)
            .filter(Car.registration_number == data.registration_number)
            .first()
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Registration number already in use",
            )

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(car, field, value)

    db.commit()
    db.refresh(car)
    return car


@router.get("/", response_model=list[CarResponse])
def get_cars(db: Session = Depends(get_db)):
    return db.query(Car).all()


@router.get("/{car_id}", response_model=CarResponse)
def get_car(car_id: int, db: Session = Depends(get_db)):
    car = db.query(Car).filter(Car.id == car_id).first()
    if car is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Car not found",
        )
    return car


@router.delete(
    "/{car_id}",
    dependencies=[Depends(admin_required)],
)
def delete_car(
    car_id: int,
    db: Session = Depends(get_db),
):
    car = db.query(Car).filter(Car.id == car_id).first()
    if car is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Car not found",
        )

    if db.query(Booking).filter(Booking.car_id == car_id).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Car has booking history and cannot be deleted",
        )

    db.delete(car)
    db.commit()
    return {"message": "Car deleted"}
