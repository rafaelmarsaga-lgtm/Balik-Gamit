import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Short-lived signed URL for a private photo (RLS decides who may read it). */
export async function signedPhotoUrl(path: string | null) {
  if (!path) return null;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("item-photos").createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}
