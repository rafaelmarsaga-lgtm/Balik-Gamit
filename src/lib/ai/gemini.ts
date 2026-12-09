import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";

export function aiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

let client: GoogleGenAI | null = null;
function getClient() {
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

/**
 * Calls Gemini for structured JSON and validates it with zod.
 * Retries once on invalid output; throws if it still fails so callers can fall back.
 */
export async function generateJson<T extends z.ZodType>(
  schema: T,
  system: string,
  prompt: string,
): Promise<z.infer<T>> {
  if (!aiConfigured()) throw new Error("AI is not configured");
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await getClient().models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(schema),
          temperature: 0.2,
          maxOutputTokens: 600,
        },
      });
      const parsed = schema.safeParse(JSON.parse(res.text ?? ""));
      if (parsed.success) return parsed.data;
      lastError = parsed.error;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Invalid AI output");
}
