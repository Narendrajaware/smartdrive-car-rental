import { useEffect, useState } from "react";
import { getCars, type Car } from "../services/api";

export function useFleet() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = async () => {
    setLoading(true);
    setError("");
    try {
      setCars(await getCars());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load vehicles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  return { cars, setCars, loading, error, refresh };
}
