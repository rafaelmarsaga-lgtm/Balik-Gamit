import type { Category } from "@/lib/types";
import { toManilaInput } from "@/lib/utils";
import { FieldRow, Input, Label, Select, Textarea } from "./ui";
import { PhotoInput } from "./photo-input";

/** Shared fields for logging a found item (guard quick-log and SDSD log). */
export function FoundItemFields({
  categories,
  userId,
  full = false,
}: {
  categories: Category[];
  userId: string;
  full?: boolean;
}) {
  const now = toManilaInput();
  return (
    <div className="space-y-4">
      <FieldRow>
        <div>
          <Label htmlFor="category_id">What is it? · Unsa ni?</Label>
          <Select id="category_id" name="category_id" required defaultValue="">
            <option value="" disabled>Choose a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="student_number" hint="(school IDs only)">Student number on the ID</Label>
          <Input id="student_number" name="student_number" placeholder="e.g. 2023-01234" />
        </div>
      </FieldRow>
      <div>
        <Label htmlFor="description">Description · Paghulagway</Label>
        <Textarea
          id="description"
          name="description"
          required
          placeholder="e.g. itom nga tumbler naay sticker / black tumbler with a sticker"
        />
      </div>
      <FieldRow>
        <div>
          <Label htmlFor="place_found">Where found · Asa nakit-an</Label>
          <Input id="place_found" name="place_found" required placeholder="e.g. Canteen, IC lobby" />
        </div>
        <div>
          <Label htmlFor="found_at">When found</Label>
          <Input id="found_at" name="found_at" type="datetime-local" defaultValue={now} required />
        </div>
      </FieldRow>
      {full && (
        <FieldRow>
          <div>
            <Label htmlFor="color" hint="(optional)">Color</Label>
            <Input id="color" name="color" />
          </div>
          <div>
            <Label htmlFor="brand" hint="(optional)">Brand</Label>
            <Input id="brand" name="brand" />
          </div>
        </FieldRow>
      )}
      <fieldset className="rounded-xl border border-stone-200 p-3">
        <legend className="px-1 text-sm font-semibold">Finder · Ang nakakita</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="finder_name">Name</Label>
            <Input id="finder_name" name="finder_name" />
          </div>
          <div>
            <Label htmlFor="finder_contact">Contact no.</Label>
            <Input id="finder_contact" name="finder_contact" inputMode="tel" />
          </div>
          <div>
            <Label htmlFor="finder_course">Course</Label>
            <Input id="finder_course" name="finder_course" />
          </div>
        </div>
      </fieldset>
      {full && (
        <div>
          <Label htmlFor="verification_details" hint="(hidden, used to verify claimants)">Unique details</Label>
          <Textarea
            id="verification_details"
            name="verification_details"
            placeholder="e.g. exact bills, wallpaper, stickers, scratches. Never shown publicly."
          />
        </div>
      )}
      <div>
        <Label htmlFor="photo_path">Photo</Label>
        <PhotoInput userId={userId} />
      </div>
    </div>
  );
}
