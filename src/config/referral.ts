/** Referral rewards (bonus practice calls), shared by the server and the UI copy. */
export const REFERRAL = {
  /** Bonus calls for the person who invited, once their friend finishes a first practice call. */
  inviterBonus: 3,
  /** Bonus calls for the friend who joined with the link. */
  friendBonus: 2,
  /** Rewarded referrals per user (anti-abuse cap). */
  maxRewarded: 10,
  /** A new account can claim an invite within this many days of signing up. */
  claimWindowDays: 14,
} as const;

/** Codes avoid look-alike characters (0/O, 1/I/L) so they're easy to read aloud. */
export const REFERRAL_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const REFERRAL_CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
export const REF_STORAGE_KEY = "fluvoca_ref";
