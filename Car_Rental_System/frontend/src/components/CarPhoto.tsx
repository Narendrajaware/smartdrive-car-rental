import { useState } from "react";
import { CarFront } from "lucide-react";
import type { Car } from "../services/api";

const carPhotos: Record<string, string> = {
  swift: "swift.jpg",
  fronx: "fronx.jpg",
  fortuner: "fortuner.jpg",
  "innova crysta": "innova-crysta.png",
  nexon: "nexon.jpg",
  creta: "creta.jpg",
  "scorpio-n": "scorpio-n.jpg",
  punch: "punch.jpg",
  ertiga: "ertiga.png",
  baleno: "baleno.jpg",
  "innova hycross": "innova-hycross.jpg",
  carens: "kia-carens.jpg",
  "bolero neo": "bolero-neo.jpg",
  xuv700: "xuv700.png",
  "traveller 12 seater": "traveller-12-seater.png",
  urbania: "force-urbania.jpg",
  "tempo traveller": "tempo-traveller.jpg",
  winger: "tata-winger.jpg",
  starbus: "tata-starbus.png",
  "mini bus": "mini-bus.jpg",
};

function fallbackImage(model: string) {
  const key = model.toLowerCase().replace(/\s+/g, "-");
  return `/static/cars/${key}.svg`;
}

export function CarPhoto({
  car,
  className = "",
}: {
  car: Pick<Car, "model">;
  className?: string;
}) {
  const filename = carPhotos[car.model.toLowerCase()];
  const [source, setSource] = useState(
    filename ? `/static/cars/${filename}` : fallbackImage(car.model),
  );
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`photo-placeholder ${className}`}>
        <CarFront size={42} strokeWidth={1.3} />
        <span>{car.model}</span>
      </div>
    );
  }

  return (
    <img
      className={`car-photo ${className}`}
      src={source}
      alt={car.model}
      loading="lazy"
      onError={() => {
        if (filename && source.endsWith(".jpg") || filename && source.endsWith(".png")) {
          setSource(fallbackImage(car.model));
        } else {
          setFailed(true);
        }
      }}
    />
  );
}
