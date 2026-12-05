"use client";

import type { ApiErrorBody } from "./types";
import { firebaseAuth } from "./firebase/client";

export class ClientApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryable: boolean,
  ) {
    super(message);
  }
}

async function authHeader(): Promise<Record<string, string>> {
  const user = firebaseAuth()?.currentUser;
  if (!user) throw new ClientApiError(401, "unauthorized", "Please sign in again.", false);
  return { Authorization: `Bearer ${await user.getIdToken()}` };
}

async function toError(res: Response): Promise<ClientApiError> {
  try {
    const body = (await res.json()) as ApiErrorBody;
    return new ClientApiError(res.status, body.error.code, body.error.message, Boolean(body.error.retryable));
  } catch {
    return new ClientApiError(res.status, "http_error", `Something went wrong (HTTP ${res.status}). Please try again.`, res.status >= 500);
  }
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers: { ...(init.headers ?? {}), ...(await authHeader()) } });
  } catch (err) {
    if (err instanceof ClientApiError) throw err;
    throw new ClientApiError(0, "network", "You appear to be offline. Check your connection and try again.", true);
  }
  if (!res.ok) throw await toError(res);
  return res;
}

export const api = {
  async get<T>(path: string): Promise<T> {
    return (await request(path)).json() as Promise<T>;
  },
  async send<T>(path: string, method: "POST" | "PATCH", body?: unknown): Promise<T> {
    const res = await request(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return res.json() as Promise<T>;
  },
  async upload<T>(path: string, form: FormData): Promise<T> {
    return (await request(path, { method: "POST", body: form })).json() as Promise<T>;
  },
  async blob(path: string, init?: RequestInit): Promise<Blob> {
    return (await request(path, init)).blob();
  },
};

export function errorMessage(err: unknown): string {
  if (err instanceof ClientApiError) return err.message;
  return "Something went wrong. Please try again.";
}
