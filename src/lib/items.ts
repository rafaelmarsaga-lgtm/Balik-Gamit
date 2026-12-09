import { field } from "@/lib/utils";

/** datetime-local values have no zone; campus time is Asia/Manila (UTC+8). */
export function manilaTimestamp(value: string | null) {
  if (!value) return new Date().toISOString();
  const withZone = /[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}:00+08:00`;
  const d = new Date(withZone);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

/** Common found-item columns read from a form. */
export function foundItemFromForm(form: FormData) {
  return {
    category_id: Number(field(form, "category_id")),
    description: field(form, "description") ?? "",
    place_found: field(form, "place_found") ?? "",
    found_at: manilaTimestamp(field(form, "found_at")),
    finder_name: field(form, "finder_name"),
    finder_contact: field(form, "finder_contact"),
    finder_course: field(form, "finder_course"),
    student_number: field(form, "student_number"),
    photo_path: field(form, "photo_path"),
  };
}
