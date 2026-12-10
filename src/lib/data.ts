import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

/** Alphabetical, but "Other" always last – where people look for it. */
export function sortCategoryNames(names: string[]) {
  const isOther = (n: string) => n.trim().toLowerCase() === "other";
  return [...names].sort((a, b) => Number(isOther(a)) - Number(isOther(b)) || a.localeCompare(b));
}

export function sortCategories<T extends { name: string }>(list: T[]) {
  const order = sortCategoryNames(list.map((c) => c.name));
  return [...list].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*");
  return sortCategories((data as Category[]) ?? []);
}

export async function getHoldingDays(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("holding_days").eq("id", 1).single();
  return data?.holding_days ?? 90;
}
