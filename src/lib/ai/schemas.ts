import { z } from "zod";

export const TagResult = z.object({
  category: z.string().max(40).describe("Short item category, e.g. bottle, umbrella, bag"),
  color: z.string().max(30).nullable().describe("Main color in English, or null"),
  brand: z.string().max(40).nullable().describe("Brand if stated, or null"),
  features: z.array(z.string().max(40)).max(8).describe("Distinguishing features in English"),
  public_summary: z
    .string()
    .max(120)
    .describe("One short line for a public board: item, color, general place. No names, numbers, amounts or unique marks."),
});
export type TagResult = z.infer<typeof TagResult>;

export const MatchResult = z
  .array(
    z.object({
      found_id: z.string(),
      confidence: z.enum(["high", "medium", "low"]),
      reason: z.string().max(160),
    }),
  )
  .max(3);
export type MatchResult = z.infer<typeof MatchResult>;
