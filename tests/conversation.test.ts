import { describe, expect, it } from "vitest";
import { followUpBudget, planNext } from "@/server/services/conversation";
import type { Question } from "@/lib/types";

const q = (id: string, followUpOf?: string): Question => ({ id, text: `Question ${id}?`, tip: "", ...(followUpOf ? { followUpOf } : {}) });

describe("planNext", () => {
  it("allows a follow-up and points at the next planned topic", () => {
    const plan = planNext([q("a"), q("b"), q("c")], "a");
    expect(plan).toMatchObject({ topicId: "a", followUpAllowed: true });
    expect(plan.nextPlanned?.id).toBe("b");
  });

  it("treats a follow-up as part of its original topic", () => {
    const plan = planNext([q("a"), q("b"), q("c"), q("f1", "a")], "f1");
    expect(plan.topicId).toBe("a");
    expect(plan.nextPlanned?.id).toBe("b");
  });

  it("stops follow-ups once the topic's budget is used", () => {
    const short = [q("a"), q("b"), q("c"), q("f1", "a"), q("f2", "a")];
    expect(planNext(short, "f2").followUpAllowed).toBe(false);
    const long = [q("a"), q("b"), q("c"), q("d"), q("e"), q("f1", "a")];
    expect(planNext(long, "f1").followUpAllowed).toBe(false);
  });

  it("ends after the last planned topic", () => {
    expect(planNext([q("a"), q("b")], "b").nextPlanned).toBeNull();
  });

  it("is safe for unknown questions", () => {
    expect(planNext([q("a")], "zzz")).toMatchObject({ followUpAllowed: false, nextPlanned: null });
  });

  it("gives shorter interviews more depth per topic", () => {
    expect(followUpBudget(3)).toBe(2);
    expect(followUpBudget(5)).toBe(1);
  });
});

import { orderQuestions } from "@/lib/question-order";

describe("orderQuestions", () => {
  it("places follow-ups right after their original question", () => {
    const ids = orderQuestions([q("a"), q("b"), q("c"), q("fa1", "a"), q("fb1", "b"), q("fa2", "a")]).map((x) => x.id);
    expect(ids).toEqual(["a", "fa1", "fa2", "b", "fb1", "c"]);
  });
  it("keeps orphaned follow-ups", () => {
    expect(orderQuestions([q("a"), q("f", "zzz")]).map((x) => x.id)).toEqual(["a", "f"]);
  });
});
