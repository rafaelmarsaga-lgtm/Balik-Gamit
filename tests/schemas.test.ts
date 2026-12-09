import { describe, expect, it } from "vitest";
import { MatchResult, TagResult } from "@/lib/ai/schemas";

describe("AI output validation", () => {
  it("accepts a valid match list and rejects bad confidence values", () => {
    expect(MatchResult.safeParse([{ found_id: "F-118", confidence: "high", reason: "Same color" }]).success).toBe(true);
    expect(MatchResult.safeParse([{ found_id: "F-118", confidence: "certain", reason: "x" }]).success).toBe(false);
  });

  it("rejects more than 3 matches", () => {
    const m = { found_id: "F-1", confidence: "low", reason: "r" };
    expect(MatchResult.safeParse([m, m, m, m]).success).toBe(false);
  });

  it("requires every tag field", () => {
    expect(TagResult.safeParse({ category: "bottle", color: "black", brand: null, features: [], public_summary: "Black bottle" }).success).toBe(true);
    expect(TagResult.safeParse({ category: "bottle" }).success).toBe(false);
  });
});
