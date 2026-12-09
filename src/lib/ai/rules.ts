/**
 * Rule filter that runs BEFORE the AI ranks anything (and works without it):
 * same category, found on or after the lost date, within 30 days, still held.
 */
export type Candidate = {
  id: string;
  code: string;
  category_id: number;
  found_at: string;
  status: string;
  color: string | null;
  brand: string | null;
  features: string[];
  description: string;
  place_found: string;
};

export type LostLike = { category_id: number; lost_on: string; color: string | null; description: string };

const HELD = new Set(["held_at_guard", "sent_to_sdsd", "held_at_sdsd", "matched"]);
export const WINDOW_DAYS = 30;
export const MAX_CANDIDATES = 15;

export function ruleFilter(lost: LostLike, items: Candidate[]): Candidate[] {
  // Allow items found earlier on the same day as the reported loss date.
  const start = new Date(`${lost.lost_on}T00:00:00+08:00`).getTime();
  const end = start + WINDOW_DAYS * 86_400_000;
  return items
    .filter((it) => it.category_id === lost.category_id && HELD.has(it.status))
    .filter((it) => {
      const t = new Date(it.found_at).getTime();
      return t >= start && t <= end;
    })
    .map((it) => ({ it, score: simpleScore(lost, it) }))
    .sort((a, b) => b.score - a.score || +new Date(a.it.found_at) - +new Date(b.it.found_at))
    .slice(0, MAX_CANDIDATES)
    .map((x) => x.it);
}

/** Cheap keyword overlap used to order candidates (and as the no-AI ranking). */
export function simpleScore(lost: LostLike, it: Candidate): number {
  const words = (s: string) =>
    new Set(s.toLowerCase().split(/[^a-zñ0-9]+/).filter((w) => w.length > 2));
  const a = words(`${lost.color ?? ""} ${lost.description}`);
  const b = words(`${it.color ?? ""} ${it.brand ?? ""} ${it.features.join(" ")} ${it.description}`);
  let overlap = 0;
  for (const w of a) if (b.has(w)) overlap++;
  const colorBonus = lost.color && it.color && lost.color.toLowerCase() === it.color.toLowerCase() ? 2 : 0;
  return overlap + colorBonus;
}
