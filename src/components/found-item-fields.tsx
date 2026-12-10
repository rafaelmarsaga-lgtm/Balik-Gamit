import type { Category } from "@/lib/types";
import { toManilaInput } from "@/lib/utils";
import { FieldRow, Input, Label, Textarea } from "./ui";
import { PhotoInput } from "./photo-input";
import { CategoryField } from "./category-field";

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
      <CategoryField categories={categories} />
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
