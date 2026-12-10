import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import type { FoundItem } from "@/lib/types";
import { Badge, Card, Input, Label, Textarea } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { releaseItem } from "../../claims-actions";

type ClaimRow = {
  verification_answers: string;
  answers_matched: boolean;
  id_checked: boolean;
  proof_notes: string | null;
  released_at: string;
  claimant: { full_name: string | null; email: string } | null;
  staff: { full_name: string | null; email: string } | null;
};

/** Claim verification and release (Module 5). */
export async function ClaimSection({ item }: { item: FoundItem; staffId: string }) {
  const supabase = await createClient();

  if (item.status === "released") {
    const { data } = await supabase
      .from("claims")
      .select(
        "verification_answers, answers_matched, id_checked, proof_notes, released_at, claimant:profiles!claims_claimant_id_fkey(full_name, email), staff:profiles!claims_released_by_fkey(full_name, email)",
      )
      .eq("found_item_id", item.id)
      .maybeSingle();
    const c = data as unknown as ClaimRow | null;
    return (
      <Card className="border-brand-200">
        <h2 className="mb-3 text-lg font-bold">Release record</h2>
        {!c ? (
          <p className="text-sm text-stone-600">Marked released, but no claim record was found.</p>
        ) : (
          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">
            <dt className="text-stone-500">Claimant (verified account)</dt>
            <dd>{c.claimant?.full_name ?? "—"} · {c.claimant?.email}</dd>
            <dt className="text-stone-500">Described before seeing it</dt>
            <dd>{c.verification_answers}</dd>
            <dt className="text-stone-500">Checks</dt>
            <dd className="flex flex-wrap gap-1">
              <Badge tone={c.answers_matched ? "green" : "red"}>Description matched</Badge>
              <Badge tone={c.id_checked ? "green" : "red"}>ID checked</Badge>
            </dd>
            <dt className="text-stone-500">Notes</dt>
            <dd>{c.proof_notes ?? "—"}</dd>
            <dt className="text-stone-500">Released</dt>
            <dd>{formatDateTime(c.released_at)} by {c.staff?.full_name ?? c.staff?.email}</dd>
          </dl>
        )}
      </Card>
    );
  }

  if (item.status === "disposed") return null;

  let ownerEmail = "";
  if (item.owner_id) {
    const { data } = await supabase.from("profiles").select("email").eq("id", item.owner_id).single();
    ownerEmail = data?.email ?? "";
  }

  return (
    <Card className="border-brand-200">
      <h2 className="text-lg font-bold">Claim &amp; release</h2>
      <p className="mb-4 text-sm text-stone-600">
        Ask the claimant to describe the item <strong>before</strong> showing it (exact bills for money; wallpaper or
        case for a phone, then unlock it in front of you). A contact number alone is never enough.
      </p>
      <form action={releaseItem} className="space-y-4">
        <input type="hidden" name="item_id" value={item.id} />
        <div>
          <Label htmlFor="claimant_email" hint="(must have a BalikGamit account)">Claimant account email</Label>
          <Input id="claimant_email" name="claimant_email" type="email" defaultValue={ownerEmail} required />
          {ownerEmail && <p className="mt-1 text-xs text-brand-700">Pre-filled: this ID was matched to this account by student number.</p>}
        </div>
        <div>
          <Label htmlFor="verification_answers">Claimant&apos;s description (before seeing the item)</Label>
          <Textarea id="verification_answers" name="verification_answers" required placeholder="Write down what the claimant says." />
        </div>
        <details className="rounded-xl border border-stone-200 p-3 text-sm">
          <summary className="cursor-pointer font-semibold">Show hidden details to compare (do not show the claimant)</summary>
          <p className="mt-2 whitespace-pre-wrap">{item.verification_details || "No hidden details were recorded. Compare with the description and photo."}</p>
        </details>
        <div className="space-y-2">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="answers_matched" className="mt-0.5 size-4" />
            The description matches the hidden details.
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="id_checked" className="mt-0.5 size-4" />
            I checked the claimant&apos;s school ID or another valid ID, and the name matches the account.
          </label>
        </div>
        <div>
          <Label htmlFor="proof_notes" hint="(optional)">Proof of ownership / notes</Label>
          <Input id="proof_notes" name="proof_notes" placeholder="e.g. unlocked the phone in front of staff" />
        </div>
        <SubmitButton pendingText="Recording release…" confirm={{ title: `Release ${item.code}?`, message: "The release record (claimant, description, ID check, your name and the time) is saved and cannot be edited later.", confirmLabel: "Release item" }}>
          Verify &amp; release item
        </SubmitButton>
      </form>
    </Card>
  );
}
