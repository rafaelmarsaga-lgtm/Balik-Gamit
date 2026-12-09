import { describe, expect, it } from "vitest";
import { MAX_CANDIDATES, ruleFilter, type Candidate } from "@/lib/ai/rules";

const base: Candidate = {
  id: "x",
  code: "F-1",
  category_id: 5,
  found_at: "2026-12-02T03:00:00Z",
  status: "held_at_sdsd",
  color: "black",
  brand: null,
  features: ["sticker"],
  description: "black tumbler with sticker",
  place_found: "IC lobby",
};
const lost = { category_id: 5, lost_on: "2026-12-01", color: "black", description: "black tumbler with a sticker" };

describe("ruleFilter", () => {
  it("keeps same-category items found on/after the lost date within 30 days", () => {
    expect(ruleFilter(lost, [base]).map((c) => c.id)).toEqual(["x"]);
  });

  it("drops other categories, items found before the loss, after 30 days, or already released", () => {
    const items: Candidate[] = [
      { ...base, id: "cat", category_id: 6 },
      { ...base, id: "before", found_at: "2026-11-29T03:00:00Z" },
      { ...base, id: "late", found_at: "2027-01-15T03:00:00Z" },
      { ...base, id: "released", status: "released" },
    ];
    expect(ruleFilter(lost, items)).toEqual([]);
  });

  it("ranks better keyword overlap first and caps the list", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ ...base, id: `n${i}`, color: "blue", features: [], description: "bottle" }));
    const result = ruleFilter(lost, [...many, { ...base, id: "best" }]);
    expect(result[0].id).toBe("best");
    expect(result).toHaveLength(MAX_CANDIDATES);
  });
});
