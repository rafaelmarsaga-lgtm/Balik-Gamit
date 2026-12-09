"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Uploads a photo straight to the private Storage bucket (under the user's own
 *  folder) and puts the stored path in a hidden input for the server action. */
export function PhotoInput({ userId, name = "photo_path" }: { userId: string; name?: string }) {
  const [path, setPath] = useState("");
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [preview, setPreview] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setStatus("error");
      return;
    }
    setStatus("uploading");
    setPreview(URL.createObjectURL(file));
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const objectPath = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient().storage.from("item-photos").upload(objectPath, file, {
      contentType: file.type,
    });
    if (error) {
      setStatus("error");
      setPath("");
      return;
    }
    setPath(objectPath);
    setStatus("done");
  }

  return (
    <div>
      <input
        id={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={onChange}
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:font-semibold file:text-brand-700"
      />
      <input type="hidden" name={name} value={path} />
      <p className="mt-1 text-xs text-stone-500" aria-live="polite">
        {status === "uploading" && "Uploading photo…"}
        {status === "done" && "Photo uploaded (private: staff only)."}
        {status === "error" && <span className="text-red-700">Upload failed. Use a JPG/PNG/WebP under 5 MB.</span>}
        {status === "idle" && "Optional. Photos are private and are never sent to the AI."}
      </p>
      {preview && status !== "error" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Selected photo preview" className="mt-2 h-28 rounded-lg object-cover" />
      )}
    </div>
  );
}
