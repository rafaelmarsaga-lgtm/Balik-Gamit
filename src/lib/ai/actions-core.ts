import "server-only";
import { createClient } from "@/lib/supabase/server";
import { aiConfigured, generateJson } from "./gemini";
import { maskPersonalData } from "./mask";
import { MATCH_SYSTEM, TAG_SYSTEM } from "./prompts";
import { MatchResult, TagResult } from "./schemas";
import { ruleFilter, simpleScore, type Candidate } from "./rules";

type Outcome = { ok: boolean; message: string };

async function isSensitiveCategory(categoryId: number) {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("sensitive, is_school_id").eq("id", categoryId).single();
  return Boolean(data?.sensitive || data?.is_school_id);
}

/**
 * Module 4 – AI tagging for a found item. Saves a DRAFT (color, brand, features,
 * public summary) with summary_approved = false; staff review and approve it.
 * Sensitive categories are never sent to the AI.
 */
export async function tagFoundItem(itemId: string): Promise<Outcome> {
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("found_items")
    .select("id, category_id, description, place_found, color, brand")
    .eq("id", itemId)
    .single();
  if (!item) return { ok: false, message: "Item not found." };
  if (await isSensitiveCategory(item.category_id)) {
    return { ok: false, message: "Sensitive category: write the tags and public summary by hand (not sent to the AI)." };
  }
  if (!aiConfigured()) return { ok: false, message: "AI is not configured; add tags and a summary by hand." };

  try {
    const text = maskPersonalData(`${item.description}\nFound at: ${item.place_found}`);
    const tags = await generateJson(TagResult, TAG_SYSTEM, `ITEM DESCRIPTION:\n${text}`);
    const { error } = await supabase
      .from("found_items")
      .update({
        color: item.color ?? tags.color,
        brand: item.brand ?? tags.brand,
        features: tags.features,
        public_summary: maskPersonalData(tags.public_summary),
        summary_approved: false,
        ai_tagged: true,
      })
      .eq("id", itemId);
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "AI drafted tags and a public summary – review and approve them." };
  } catch {
    return { ok: false, message: "The AI is unavailable right now; the item was saved without tags." };
  }
}

/** Module 4 – AI tagging for a lost report (tags only, nothing is posted). */
export async function tagLostReport(reportId: string): Promise<void> {
  const supabase = await createClient();
  const { data: r } = await supabase
    .from("lost_reports")
    .select("id, category_id, description, place_lost")
    .eq("id", reportId)
    .single();
  if (!r || !aiConfigured() || (await isSensitiveCategory(r.category_id))) return;
  try {
    const tags = await generateJson(
      TagResult,
      TAG_SYSTEM,
      `ITEM DESCRIPTION:\n${maskPersonalData(`${r.description}\nLost at: ${r.place_lost}`)}`,
    );
    await supabase.from("lost_reports").update({ tags }).eq("id", reportId);
  } catch {
    // Fallback: the report stays usable without tags.
  }
}

/**
 * Module 4 – match suggestions for one lost report.
 * 1. Rule filter (same category, found on/after the lost date, ≤30 days, ≤15 items).
 * 2. If the category is not sensitive and the AI is up, Gemini ranks the top 3.
 *    Otherwise the rule ranking is used. Results are stored as PENDING matches
 *    for staff to confirm or reject; nobody is notified yet.
 */
export async function suggestMatches(reportId: string): Promise<Outcome> {
  const supabase = await createClient();
  const { data: lost } = await supabase
    .from("lost_reports")
    .select("id, category_id, lost_on, color, brand, description, place_lost, tags")
    .eq("id", reportId)
    .single();
  if (!lost) return { ok: false, message: "Report not found." };

  const start = new Date(`${lost.lost_on}T00:00:00+08:00`);
  const end = new Date(start.getTime() + 31 * 86_400_000);
  const { data: pool } = await supabase
    .from("found_items")
    .select("id, code, category_id, found_at, status, color, brand, features, description, place_found")
    .eq("category_id", lost.category_id)
    .gte("found_at", start.toISOString())
    .lte("found_at", end.toISOString())
    .limit(200);

  const candidates = ruleFilter(lost, (pool as Candidate[]) ?? []);
  if (candidates.length === 0) return { ok: true, message: "No found items pass the rule filter yet." };

  let rows: { found_item_id: string; source: "ai" | "rule"; confidence: string | null; reason: string; rank: number }[] = [];
  let usedAi = false;

  if (aiConfigured() && !(await isSensitiveCategory(lost.category_id))) {
    try {
      const byCode = new Map(candidates.map((c) => [c.code, c]));
      const prompt =
        `LOST REPORT:\n${maskPersonalData(
          `color: ${lost.color ?? "?"}; brand: ${lost.brand ?? "?"}; lost on ${lost.lost_on} at ${lost.place_lost}; ` +
            `description: ${lost.description}; tags: ${JSON.stringify(lost.tags ?? {})}`,
        )}\n\nFOUND ITEMS:\n` +
        candidates
          .map((c) =>
            maskPersonalData(
              `- found_id: ${c.code}; color: ${c.color ?? "?"}; brand: ${c.brand ?? "?"}; features: ${c.features.join(", ")}; ` +
                `found ${c.found_at.slice(0, 10)} at ${c.place_found}; description: ${c.description}`,
            ),
          )
          .join("\n");
      const ranked = await generateJson(MatchResult, MATCH_SYSTEM, prompt);
      rows = ranked
        .filter((m) => byCode.has(m.found_id)) // ignore any ID the AI invented
        .map((m, i) => ({
          found_item_id: byCode.get(m.found_id)!.id,
          source: "ai" as const,
          confidence: m.confidence,
          reason: m.reason.slice(0, 160),
          rank: i + 1,
        }));
      usedAi = true;
    } catch {
      usedAi = false;
    }
  }

  if (!usedAi) {
    rows = candidates.slice(0, 3).map((c, i) => ({
      found_item_id: c.id,
      source: "rule" as const,
      confidence: null,
      reason: `Same category, found ${c.found_at.slice(0, 10)} at ${c.place_found} (keyword score ${simpleScore(lost, c)}).`,
      rank: i + 1,
    }));
  }

  if (rows.length === 0) return { ok: true, message: "The AI found no likely match among the candidates." };

  // Keep earlier staff decisions; only add new pending suggestions.
  const { error } = await supabase.from("matches").upsert(
    rows.map((r) => ({ ...r, lost_report_id: reportId })),
    { onConflict: "lost_report_id,found_item_id", ignoreDuplicates: true },
  );
  if (error) return { ok: false, message: error.message };
  return {
    ok: true,
    message: `${rows.length} suggestion(s) ${usedAi ? "from the AI" : "from the rule filter (AI not used)"} waiting for staff review.`,
  };
}
