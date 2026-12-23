from decimal import Decimal

from app import models
from app.database import SessionLocal

SEED_CARS = [
    ("Maruti Suzuki", "Swift", "MH12SD1001", "2200"),
    ("Maruti Suzuki", "Fronx", "MH12SD1002", "2500"),
    ("Toyota", "Fortuner", "MH12SD1003", "5200"),
    ("Toyota", "Innova Crysta", "MH12SD1004", "4800"),
    ("Tata", "Nexon", "MH12SD1005", "2600"),
    ("Hyundai", "Creta", "MH12SD1006", "3000"),
    ("Mahindra", "Scorpio-N", "MH12SD1007", "3800"),
    ("Tata", "Punch", "MH12SD1008", "2100"),
    ("Maruti Suzuki", "Ertiga", "MH12SD1009", "2800"),
    ("Maruti Suzuki", "Baleno", "MH12SD1010", "2400"),
    ("Toyota", "Innova Hycross", "MH12SD1011", "4500"),
    ("Kia", "Carens", "MH12SD1012", "3200"),
    ("Mahindra", "Bolero Neo", "MH12SD1013", "2600"),
    ("Mahindra", "XUV700", "MH12SD1014", "4200"),
    ("Force", "Traveller 12 Seater", "MH12SD1015", "3500"),
    ("Force", "Urbania", "MH12SD1016", "5500"),
    ("Force", "Tempo Traveller", "MH12SD1017", "4000"),
    ("Tata", "Winger", "MH12SD1018", "3600"),
    ("Tata", "Starbus", "MH12SD1019", "6500"),
    ("Ashok Leyland", "Mini Bus", "MH12SD1020", "7000"),
]
CAR_SPECS = {
    "Swift": ("hatchback", 5),
    "Fronx": ("crossover", 5),
    "Fortuner": ("suv", 7),
    "Innova Crysta": ("mpv", 7),
    "Nexon": ("suv", 5),
    "Creta": ("suv", 5),
    "Scorpio-N": ("suv", 7),
    "Punch": ("crossover", 5),
    "Ertiga": ("mpv", 7),
    "Baleno": ("hatchback", 5),
    "Innova Hycross": ("mpv", 7),
    "Carens": ("mpv", 7),
    "Bolero Neo": ("suv", 7),
    "XUV700": ("suv", 7),
    "Traveller 12 Seater": ("van", 12),
    "Urbania": ("van", None),
    "Tempo Traveller": ("van", None),
    "Winger": ("van", None),
    "Starbus": ("minibus", None),
    "Mini Bus": ("minibus", None),
}


def seed_cars() -> None:
    db = SessionLocal()
    try:
        for brand, model, registration_number, price in SEED_CARS:
            vehicle_type, seating_capacity = CAR_SPECS[model]
            existing = (
                db.query(models.Car)
                .filter(
                    (models.Car.registration_number == registration_number)
                    | (
                        (models.Car.brand == brand)
                        & (models.Car.model == model)
                    )
                )
                .first()
            )
            if existing is not None:
                if existing.brand == brand and existing.model == model:
                    if existing.vehicle_type is None:
                        existing.vehicle_type = vehicle_type
                    if existing.seating_capacity is None:
                        existing.seating_capacity = seating_capacity
            else:
                db.add(
                    models.Car(
                        brand=brand,
                        model=model,
                        vehicle_type=vehicle_type,
                        seating_capacity=seating_capacity,
                        registration_number=registration_number,
                        price_per_day=Decimal(price),
                        is_available=True,
                    )
                )
        db.commit()
    finally:
        db.close()
