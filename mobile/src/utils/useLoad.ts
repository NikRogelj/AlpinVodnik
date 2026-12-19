import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

interface UseLoadOptions {
  // Če je false, se podatki ne naložijo (npr. dokler ni prijavljenega uporabnika).
  enabled?: boolean;
  // Ponovno naloži podatke vsakič, ko se zaslon vrne v ospredje (npr. po urejanju).
  refetchOnFocus?: boolean;
}

// Enostaven nalagalnik podatkov: { data, error, isLoading, reload }.
export function useLoad<T>(
  loader: () => Promise<T>,
  deps: readonly unknown[],
  { enabled = true, refetchOnFocus = false }: UseLoadOptions = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(enabled);
  const [tick, setTick] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError("");
    loaderRef
      .current()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Prišlo je do napake.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled]);

  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (!refetchOnFocus) return;
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      setTick((t) => t + 1);
    }, [refetchOnFocus])
  );

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { data, setData, error, isLoading, reload };
}
