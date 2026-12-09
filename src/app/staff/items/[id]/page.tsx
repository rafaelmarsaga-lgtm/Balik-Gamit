import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data";
import { signedPhotoUrl } from "@/lib/photos";
import { formatDateTime, toManilaInput } from "@/lib/utils";
import { STATUS_LABEL, type FoundItem, type ItemStatus } from "@/lib/types";
import { AiLabel, Badge, Card, FieldRow, Input, Label, Select, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { ItemStatusBadge } from "@/components/status-badge";
import { ClaimSection } from "./claim-section";
import { deleteFoundItem, runAiTag, updateFoundItem } from "../../actions";

export const metadata: Metadata = { title: "Found item" };

const EDITABLE_STATUSES: ItemStatus[] = ["held_at_guard", "sent_to_sdsd", "held_at_sdsd", "matched", "disposed"];

export default async function FoundItemPage({ params }: PageProps<"/staff/items/[id]">) {
  const staff = await requireRole(["staff", "admin"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("found_items").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const item = data as FoundItem;

  const [categories, photoUrl, { data: history }, { data: logger }] = await Promise.all([
    getCategories(),
    signedPhotoUrl(item.photo_path),
    supabase
      .from("status_history")
      .select("id, from_status, to_status, created_at, changed_by:profiles(full_name, email)")
      .eq("found_item_id", id)
      .order("created_at"),
    item.logged_by
      ? supabase.from("profiles").select("full_name, email, role").eq("id", item.logged_by).single()
      : Promise.resolve({ data: null }),
  ]);
  const category = categories.find((c) => c.id === item.category_id);
  const sensitive = Boolean(category?.sensitive || category?.is_school_id);
  const foundLocal = toManilaInput(item.found_at);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/staff" className="text-sm font-semibold text-brand-700 hover:underline">← Staff desk</Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-brand-900">{item.code}</h1>
          <ItemStatusBadge status={item.status} />
          <Badge>{category?.name}</Badge>
          {category?.is_school_id && <Badge tone="red">School ID – never public, never sent to AI</Badge>}
          {!category?.is_school_id && category?.sensitive && <Badge tone="red">Sensitive – not sent to AI</Badge>}
        </div>
        <p className="mt-1 text-sm text-stone-600">
          Logged {formatDateTime(item.created_at)} by {logger?.full_name ?? logger?.email ?? "seed data"} ·{" "}
          {item.location === "guard_house" ? "Guard house" : "SDSD office"}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="mb-3 text-lg font-bold">Item record</h2>
          <form action={updateFoundItem} className="space-y-4">
            <input type="hidden" name="id" value={item.id} />
            <FieldRow>
              <div>
                <Label htmlFor="category_id">Category</Label>
                <Select id="category_id" name="category_id" defaultValue={item.category_id}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={item.status} disabled={item.status === "released"}>
                  {(item.status === "released" ? ["released" as ItemStatus] : EDITABLE_STATUSES).map((s) => (
                    <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                  ))}
                </Select>
                {item.status === "released" && <input type="hidden" name="status" value="released" />}
              </div>
            </FieldRow>
            <div>
              <Label htmlFor="description" hint="(private)">Description</Label>
              <Textarea id="description" name="description" defaultValue={item.description} required />
            </div>
            <FieldRow>
              <div>
                <Label htmlFor="color">Color</Label>
                <Input id="color" name="color" defaultValue={item.color ?? ""} />
              </div>
              <div>
                <Label htmlFor="brand">Brand</Label>
                <Input id="brand" name="brand" defaultValue={item.brand ?? ""} />
              </div>
            </FieldRow>
            <div>
              <Label htmlFor="features" hint="(comma-separated tags)">Features</Label>
              <Input id="features" name="features" defaultValue={item.features.join(", ")} />
            </div>
            <FieldRow>
              <div>
                <Label htmlFor="place_found">Where found</Label>
                <Input id="place_found" name="place_found" defaultValue={item.place_found} required />
              </div>
              <div>
                <Label htmlFor="found_at">When found</Label>
                <Input id="found_at" name="found_at" type="datetime-local" defaultValue={foundLocal} />
              </div>
            </FieldRow>
            <FieldRow>
              <div>
                <Label htmlFor="location">Current location</Label>
                <Select id="location" name="location" defaultValue={item.location}>
                  <option value="guard_house">Guard house</option>
                  <option value="sdsd">SDSD office</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="student_number" hint="(school IDs)">Student number</Label>
                <Input id="student_number" name="student_number" defaultValue={item.student_number ?? ""} />
              </div>
            </FieldRow>
            <div>
              <Label htmlFor="verification_details" hint="(hidden, for verifying claimants)">Unique details</Label>
              <Textarea id="verification_details" name="verification_details" defaultValue={item.verification_details ?? ""} />
            </div>

            {!category?.is_school_id && (
              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="public_summary">Public board summary</Label>
                  {item.ai_tagged && !item.summary_approved && <AiLabel />}
                </div>
                <Input
                  id="public_summary"
                  name="public_summary"
                  defaultValue={item.public_summary ?? ""}
                  maxLength={120}
                  placeholder="e.g. Black tumbler, found at the IC lobby"
                />
                <p className="mt-1 text-xs text-stone-600">
                  Category, color, general place only. Never names, amounts or unique marks.
                </p>
                <label className="mt-2 flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" name="summary_approved" defaultChecked={item.summary_approved} className="size-4" />
                  Approved – show on the public board
                </label>
              </div>
            )}
            <SubmitButton>Save record</SubmitButton>
          </form>
          {!sensitive && (
            <form action={runAiTag} className="mt-3 border-t border-stone-100 pt-3">
              <input type="hidden" name="id" value={item.id} />
              <SubmitButton variant="secondary" pendingText="Asking the AI…">
                ✨ {item.ai_tagged ? "Redo AI tags & summary" : "Draft tags & summary with AI"}
              </SubmitButton>
              <p className="mt-1 text-xs text-stone-500">Sends only the masked description text. Staff must approve the result.</p>
            </form>
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <h2 className="mb-2 text-lg font-bold">Photo</h2>
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt={`Photo of ${item.code}`} className="w-full rounded-xl object-cover" />
            ) : (
              <p className="text-sm text-stone-500">No photo.</p>
            )}
          </Card>
          <Card>
            <h2 className="mb-2 text-lg font-bold">Finder</h2>
            <dl className="grid grid-cols-3 gap-y-1 text-sm">
              <dt className="text-stone-500">Name</dt><dd className="col-span-2">{item.finder_name ?? "—"}</dd>
              <dt className="text-stone-500">Contact</dt><dd className="col-span-2">{item.finder_contact ?? "—"}</dd>
              <dt className="text-stone-500">Course</dt><dd className="col-span-2">{item.finder_course ?? "—"}</dd>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-2 text-lg font-bold">Status history</h2>
            <ol className="space-y-2 text-sm">
              {(history ?? []).map((h) => {
                const by = h.changed_by as unknown as { full_name: string | null; email: string } | null;
                return (
                  <li key={h.id} className="border-l-2 border-brand-200 pl-3">
                    <span className="font-semibold">{STATUS_LABEL[h.to_status as ItemStatus]}</span>
                    <span className="block text-xs text-stone-500">
                      {formatDateTime(h.created_at)} · {by?.full_name ?? by?.email ?? "system"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </div>

      <ClaimSection item={item} staffId={staff.id} />

      {staff.role === "admin" || item.status !== "released" ? (
        <form action={deleteFoundItem} className="border-t border-stone-200 pt-4">
          <input type="hidden" name="id" value={item.id} />
          <SubmitButton variant="ghost" className="text-red-700" pendingText="Deleting…" confirmText={`Delete ${item.code} permanently? This also deletes its history and matches.`}>
            Delete this record
          </SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
