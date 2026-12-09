import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").order("name");
  return (data as Category[]) ?? [];
}

export async function getHoldingDays(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("holding_days").eq("id", 1).single();
  return data?.holding_days ?? 90;
}
