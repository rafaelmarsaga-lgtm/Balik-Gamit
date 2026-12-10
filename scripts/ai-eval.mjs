// 40-case accuracy test for the AI match suggester (proposal target: ≥ 80% top-3).
// Usage: npm run ai:eval   (reads GEMINI_API_KEY from .env.local)
// Uses the same prompt, masking, rule window and zod schema as the app.
import { readFile } from "node:fs/promises";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { maskPersonalData } from "../src/lib/ai/mask.ts";
import { MATCH_SYSTEM } from "../src/lib/ai/prompts.ts";
import { MatchResult } from "../src/lib/ai/schemas.ts";

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("GEMINI_API_KEY is not set (add it to .env.local).");
  process.exit(1);
}
const model = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const ai = new GoogleGenAI({ apiKey: key });
const data = JSON.parse(await readFile(new URL("./ai-testset.json", import.meta.url), "utf8"));

const DAY = 86_400_000;
const GAP_MS = Number(process.env.AI_EVAL_GAP_MS ?? 4500); // ≤ ~13 requests/minute
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let apiErrors = 0;
let hits = 0;
let top1 = 0;
const misses = [];

for (const [i, c] of data.cases.entries()) {
  // Same rule filter as the app: same category, found on/after the lost date, within 30 days.
  const start = new Date(c.date).getTime();
  const candidates = data.found.filter(
    (f) => f.category === c.category && new Date(f.date).getTime() >= start && new Date(f.date).getTime() <= start + 30 * DAY,
  );
  const prompt =
    `LOST REPORT:\n${maskPersonalData(`lost on ${c.date} at ${c.place}; description: ${c.text}`)}\n\nFOUND ITEMS:\n` +
    candidates.map((f) => maskPersonalData(`- found_id: ${f.id}; found ${f.date} at ${f.place}; description: ${f.text}`)).join("\n");

  let ranked = [];
  // Free tier allows 15 requests/minute: space calls out, and retry on
  // rate-limit (429) or overload (503) so API errors are not counted as AI misses.
  for (let attempt = 1; attempt <= 4; attempt++) {
    await sleep(GAP_MS);
    try {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: MATCH_SYSTEM,
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(MatchResult),
          temperature: 0.2,
        },
      });
      ranked = MatchResult.parse(JSON.parse(res.text ?? "[]"));
      break;
    } catch (err) {
      const retryable = /429|503|RESOURCE_EXHAUSTED|UNAVAILABLE/.test(String(err.message));
      if (!retryable || attempt === 4) {
        apiErrors++;
        console.log(`#${i + 1} error: ${String(err.message).slice(0, 120)}`);
        break;
      }
      const wait = Number(String(err.message).match(/retry in (\d+)/i)?.[1] ?? 20) * 1000 + 1000;
      console.log(`#${i + 1} API busy (attempt ${attempt}), waiting ${Math.round(wait / 1000)}s…`);
      await sleep(wait);
    }
  }
  const ids = ranked.map((r) => r.found_id);
  const ok = ids.includes(c.expected);
  if (ok) hits++;
  if (ids[0] === c.expected) top1++;
  if (!ok) misses.push({ case: i + 1, expected: c.expected, got: ids });
  console.log(`#${String(i + 1).padStart(2)} ${ok ? "✔" : "✘"} expected ${c.expected}, got [${ids.join(", ")}]`);
}

const n = data.cases.length;
console.log(`\nModel: ${model}`);
console.log(`Top-3 accuracy: ${hits}/${n} = ${((hits / n) * 100).toFixed(1)}%  (target ≥ 80%)`);
console.log(`Top-1 accuracy: ${top1}/${n} = ${((top1 / n) * 100).toFixed(1)}%`);
console.log(`API errors (counted as misses): ${apiErrors}`);
if (misses.length) console.log("Misses:", JSON.stringify(misses));
process.exit(hits / n >= 0.8 ? 0 : 1);
