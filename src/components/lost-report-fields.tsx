import type { Category, LostReport } from "@/lib/types";
import { todayManila } from "@/lib/utils";
import { FieldRow, Input, Label, Select, Textarea } from "./ui";
import { PhotoInput } from "./photo-input";

export function LostReportFields({
  categories,
  userId,
  report,
}: {
  categories: Category[];
  userId: string;
  report?: LostReport;
}) {
  const today = todayManila();
  return (
    <div className="space-y-4">
      <FieldRow>
        <div>
          <Label htmlFor="category_id">What did you lose? · Unsa ang nawala?</Label>
          <Select id="category_id" name="category_id" required defaultValue={report?.category_id ?? ""}>
            <option value="" disabled>Choose a category</option>
            {categories.filter((c) => !c.is_school_id).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <p className="mt-1 text-xs text-stone-500">Lost your school ID? Add your student number in your profile – you are notified automatically.</p>
        </div>
        <div>
          <Label htmlFor="lost_on">When did you lose it?</Label>
          <Input id="lost_on" name="lost_on" type="date" max={today} defaultValue={report?.lost_on ?? today} required />
        </div>
      </FieldRow>
      <FieldRow>
        <div>
          <Label htmlFor="color" hint="(optional)">Color</Label>
          <Input id="color" name="color" defaultValue={report?.color ?? ""} />
        </div>
        <div>
          <Label htmlFor="brand" hint="(optional)">Brand</Label>
          <Input id="brand" name="brand" defaultValue={report?.brand ?? ""} />
        </div>
      </FieldRow>
      <div>
        <Label htmlFor="place_lost">Where did you lose it? · Asa nawala?</Label>
        <Input id="place_lost" name="place_lost" required defaultValue={report?.place_lost ?? ""} placeholder="e.g. Library 2nd floor, canteen" />
      </div>
      <div>
        <Label htmlFor="description">Describe it · Ihulagway</Label>
        <Textarea
          id="description"
          name="description"
          required
          defaultValue={report?.description ?? ""}
          placeholder="Bisaya, Filipino or English is fine. e.g. itom nga tumbler naay sticker sa BTS"
        />
        <p className="mt-1 text-xs text-stone-500">
          Keep one unique detail to yourself – staff will ask you about it when you claim the item.
        </p>
      </div>
      {!report && (
        <div>
          <Label htmlFor="photo_path">Photo</Label>
          <PhotoInput userId={userId} />
        </div>
      )}
    </div>
  );
}
