import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { Card, ConsentNotice, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { FoundItemFields } from "@/components/found-item-fields";
import { staffLogItem } from "../../actions";

export const metadata: Metadata = { title: "Log found item" };

export default async function NewFoundItemPage() {
  const staff = await requireRole(["staff", "admin"]);
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Log a found item"
        subtitle="Items brought straight to the SDSD (OSDS) office. For school IDs, enter the student number to notify the owner."
      />
      <Card>
        <form action={staffLogItem} className="space-y-4">
          <FoundItemFields categories={categories} userId={staff.id} full />
          <ConsentNotice />
          <SubmitButton className="w-full" pendingText="Logging…">Log item</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
