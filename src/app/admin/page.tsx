import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { sortCategories } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Category, type Profile, type Role } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Badge, Card, Input, Label, PageHeader, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { deleteCategory, saveCategory, saveSettings, setRole } from "./actions";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const admin = await requireRole(["admin"]);
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const supabase = await createClient();

  let usersQuery = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50);
  if (query) usersQuery = usersQuery.or(`email.ilike.%${query.replace(/[%,()]/g, "")}%,full_name.ilike.%${query.replace(/[%,()]/g, "")}%`);
  const [{ data: users }, { data: categories }, { data: settings }] = await Promise.all([
    usersQuery,
    supabase.from("categories").select("*"),
    supabase.from("settings").select("*").eq("id", 1).single(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="Admin" subtitle="Accounts and roles, item categories, and the holding period." />

      <Card>
        <h2 className="mb-3 text-lg font-bold">Accounts and roles</h2>
        <p className="mb-3 text-sm text-stone-600">
          New sign-ins are campus users. Only an admin can make someone a guard, SDSD staff or admin.
        </p>
        <form className="mb-4 flex gap-2">
          <Input name="q" defaultValue={query} placeholder="Search name or email" aria-label="Search accounts" />
          <button className="rounded-xl bg-stone-800 px-4 text-sm font-semibold text-white">Search</button>
        </form>
        <ul className="divide-y divide-stone-100">
          {(users as Profile[] | null)?.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{u.full_name ?? "—"}</p>
                <p className="truncate text-xs text-stone-500">
                  {u.email} · joined {formatDate(u.created_at)}
                </p>
              </div>
              <form action={setRole} className="flex items-center gap-2">
                <input type="hidden" name="user_id" value={u.id} />
                <Select name="role" defaultValue={u.role} aria-label={`Role for ${u.email}`} className="w-36" disabled={u.id === admin.id}>
                  {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                    <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                  ))}
                </Select>
                {u.id === admin.id ? <Badge tone="green">You</Badge> : <SubmitButton variant="secondary" pendingText="…">Save</SubmitButton>}
              </form>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Item categories</h2>
        <p className="mb-3 text-sm text-stone-600">
          <strong>Sensitive</strong> categories are never sent to the AI. <strong>School ID</strong> categories use
          student-number auto-notify and never appear on the public board.
        </p>
        <ul className="divide-y divide-stone-100">
          {sortCategories((categories as Category[]) ?? []).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
              <form action={saveCategory} className="flex flex-1 flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={c.id} />
                <Input name="name" defaultValue={c.name} aria-label="Category name" className="w-48 flex-1" />
                <label className="flex items-center gap-1 text-sm">
                  <input type="checkbox" name="sensitive" defaultChecked={c.sensitive} /> Sensitive
                </label>
                <label className="flex items-center gap-1 text-sm">
                  <input type="checkbox" name="is_school_id" defaultChecked={c.is_school_id} /> School ID
                </label>
                <SubmitButton variant="secondary" pendingText="…">Update</SubmitButton>
              </form>
              <form action={deleteCategory}>
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton variant="ghost" pendingText="…" confirm={{ title: `Delete "${c.name}"?`, message: "Categories that are already used by items or reports cannot be deleted.", confirmLabel: "Delete category", tone: "danger" }}>
                  Delete
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
        <form action={saveCategory} className="mt-4 flex flex-wrap items-end gap-2 border-t border-stone-100 pt-4">
          <div className="flex-1">
            <Label htmlFor="new-cat">New category</Label>
            <Input id="new-cat" name="name" placeholder="e.g. Calculator" required />
          </div>
          <label className="flex items-center gap-1 pb-3 text-sm">
            <input type="checkbox" name="sensitive" /> Sensitive
          </label>
          <SubmitButton>Add</SubmitButton>
        </form>
      </Card>

      <Card>
        <h2 className="mb-1 text-lg font-bold">Holding period</h2>
        <p className="mb-3 text-sm text-stone-600">
          Items held longer than this are flagged on the reports page for an SDSD decision.
        </p>
        <form action={saveSettings} className="flex items-end gap-2">
          <div>
            <Label htmlFor="holding_days">Days</Label>
            <Input id="holding_days" name="holding_days" type="number" min={7} max={730} defaultValue={settings?.holding_days ?? 90} className="w-28" />
          </div>
          <SubmitButton>Save</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
