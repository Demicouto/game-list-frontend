import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../services/api";
import { steamApi } from "../services/steam-api";
import type { SteamStatus } from "../types/steam";

export function useSteamStatus(enabled = true) {
  const [status, setStatus] = useState<SteamStatus | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  // Cada busca aborta a anterior: só a mais recente (e montada) atualiza o estado.
  const load = useCallback(async (): Promise<SteamStatus | null> => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setLoading(true); setError(null);
    try {
      const next = await steamApi.status(current.signal);
      if (current.signal.aborted) return null;
      setStatus(next); setLoading(false);
      return next;
    } catch (failure) {
      if (current.signal.aborted) return null;
      setError(failure instanceof ApiError ? failure.message : "Não foi possível carregar a conta Steam. Tente novamente.");
      setLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void load();
    return () => controller.current?.abort();
  }, [enabled, load]);

  const refresh = useCallback(async () => (enabled ? load() : null), [enabled, load]);

  return { status, loading: enabled && loading, error, refresh };
}
