"use client";

import { useEffect } from "react";
import { REFERRAL_CODE_RE, REF_STORAGE_KEY } from "@/config/referral";

/**
 * Remembers an invite code from `?ref=CODE` so it can be claimed after sign-in.
 * Only the 6-character code is kept, in this browser's local storage.
 */
export function RefCapture() {
  useEffect(() => {
    try {
      const code = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
      if (code && REFERRAL_CODE_RE.test(code)) localStorage.setItem(REF_STORAGE_KEY, code);
    } catch {
      /* storage blocked: invites are a bonus, not required */
    }
  }, []);
  return null;
}
