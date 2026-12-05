import { describe, expect, it } from "vitest";
import { normalizePrivateKey } from "@/server/firebase-admin";

const BODY = ["-----BEGIN PRIVATE KEY-----", "MIIEabc", "-----END PRIVATE KEY-----"];
const EXPECTED = BODY.join("\n") + "\n";
const BS = String.fromCharCode(92);

describe("normalizePrivateKey", () => {
  it("handles literal \n sequences", () => expect(normalizePrivateKey(BODY.join(BS + "n"))).toBe(EXPECTED));
  it("handles wrapping quotes", () => expect(normalizePrivateKey(`"${BODY.join(BS + "n")}"`)).toBe(EXPECTED));
  it("handles real newlines and CRLF", () => expect(normalizePrivateKey(BODY.join("\r\n"))).toBe(EXPECTED));
  it("returns undefined when empty", () => expect(normalizePrivateKey(undefined)).toBeUndefined());
});
