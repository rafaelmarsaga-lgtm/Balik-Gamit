export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  });
}

export function daysBetween(a: string | Date, b: string | Date) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
}

/** Reads a trimmed text field from FormData; empty strings become null. */
export function field(form: FormData, name: string): string | null {
  const v = form.get(name);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

/** Builds "/path?ok=..." or "/path?error=..." for flash messages. */
export function withMessage(path: string, kind: "ok" | "error", message: string) {
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${kind}=${encodeURIComponent(message)}`;
}

/** Value for a datetime-local input in campus time (Asia/Manila, UTC+8). */
export function toManilaInput(value: string | Date = new Date()) {
  return new Date(new Date(value).getTime() + 8 * 3600_000).toISOString().slice(0, 16);
}

/** Today's date (YYYY-MM-DD) in campus time. */
export function todayManila() {
  return toManilaInput().slice(0, 10);
}
