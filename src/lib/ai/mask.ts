/**
 * Removes personal details from item text before it is sent to the AI.
 * Masks: emails, PH phone numbers, student/ID numbers (long digit runs),
 * and names introduced by common English/Filipino/Bisaya cues
 * ("name:", "owner", "si", "ni", "kay", "pangalan").
 */
const CUE = /(?:name|named|owner|owned by|belongs to|pangalan|ngalan|si|ni|kay|kang)/.source;
const NAME = /[A-ZÑ][a-zñ'.-]+(?:\s+[A-ZÑ][a-zñ'.-]+){0,3}/.source;
const NAME_AFTER_CUE = new RegExp(String.raw`\b(${CUE})(\s*[:\-]?\s+)(${NAME})`, "gi");

export function maskPersonalData(text: string): string {
  return (
    text
      // emails
      .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
      // PH mobile numbers: 09xx xxx xxxx, +63 9xx..., with optional separators
      .replace(/(?:\+?63|0)\s?9\d{2}[\s-]?\d{3}[\s-]?\d{4}/g, "[phone]")
      // student / ID numbers like 2023-01234, 2023 01234, or any 6+ digit run
      .replace(/\b\d{4}[-\s]\d{3,6}\b/g, "[id-number]")
      .replace(/\b\d{6,}\b/g, "[number]")
      // names after cues, e.g. "name: Juan Dela Cruz", "kay Maria", "owned by Pedro Santos"
      .replace(NAME_AFTER_CUE, (_m, cue, sep, name) => {
        // Only mask when the captured words really are capitalized (looks like a name).
        return /^[A-ZÑ]/.test(name) ? `${cue}${sep}[name]` : `${cue}${sep}${name}`;
      })
  );
}
