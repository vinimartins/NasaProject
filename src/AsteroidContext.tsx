import { createContext, ReactNode, useCallback, useEffect, useState } from "react";
import { Approach } from "./domain/asteroids";
import { fetchApproaches } from "./services/api";

interface AsteroidState {
  items: Approach[];
  loading: boolean;
  error: string;
  reload: () => void;
}

export const AsteroidContext = createContext<AsteroidState>({
  items: [],
  loading: true,
  error: "",
  reload: () => undefined,
});

export function AsteroidProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Approach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    fetchApproaches(setItems)
      .then(setItems)
      .catch((e) => setError(e?.message || "Não foi possível carregar os dados da NASA agora. Tente novamente."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(reload, [reload]);

  return (
    <AsteroidContext.Provider value={{ items, loading, error, reload }}>
      {children}
    </AsteroidContext.Provider>
  );
}
