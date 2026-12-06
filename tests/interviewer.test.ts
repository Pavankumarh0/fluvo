import { describe, expect, it } from "vitest";
import { LINE_IDS, leadInFor, lineText } from "@/config/interviewer";
import { ROLE_IDS } from "@/config/options";

describe("interviewer lines", () => {
  it("has non-empty text for every line and role", () => {
    for (const id of LINE_IDS) for (const role of ROLE_IDS) expect(lineText(id, role).length).toBeGreaterThan(3);
  });
  it("mentions the role in the intro", () => {
    expect(lineText("intro", "sales")).toContain("a sales role");
    expect(lineText("intro", null)).toContain("the role");
  });
  it("uses intro first, 'last' before the final question, acks in between", () => {
    expect(leadInFor(0, 5, true)).toBe("intro");
    expect(leadInFor(4, 5, false)).toBe("last");
    expect(leadInFor(2, 5, false)).toMatch(/^ack[1-4]$/);
  });
  it("keeps lines short enough to stay cheap and cacheable", () => {
    for (const id of LINE_IDS) expect(lineText(id, "graduate").length).toBeLessThan(220);
  });
});

describe("reaction lines stay short (they are spoken between every answer and question)", () => {
  it("keeps acknowledgements to a few words", () => {
    for (const id of ["ack1", "ack2", "ack3", "ack4", "last"] as const) {
      expect(lineText(id, "sales").split(/\s+/).length).toBeLessThanOrEqual(6);
    }
  });
});
