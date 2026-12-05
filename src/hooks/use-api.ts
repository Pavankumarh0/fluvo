"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api-client";

type Result<T> = { key: string; data: T | null; error: string | null };

/** Minimal data loader with loading / error / retry states. */
export function useApi<T>(path: string | null) {
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const key = path ? `${path}#${nonce}` : null;

  useEffect(() => {
    if (!key || !path) return;
    let cancelled = false;
    api
      .get<T>(path)
      .then((d) => !cancelled && setResult({ key, data: d, error: null }))
      .catch((e) => !cancelled && setResult((prev) => ({ key, data: prev?.data ?? null, error: errorMessage(e) })));
    return () => {
      cancelled = true;
    };
  }, [key, path]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const loading = key !== null && result?.key !== key;
  return {
    data: result?.data ?? null,
    // Hide a stale error while a retry is in flight.
    error: loading ? null : (result?.error ?? null),
    loading,
    reload,
  };
}
