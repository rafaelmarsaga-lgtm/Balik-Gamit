import type { CSSProperties } from "react";
import { formatDate } from "@/lib/utils";
import { cx } from "./ui";

export type TagItem = {
  id: string;
  code: string;
  category: string;
  public_summary: string;
  place_found: string;
  found_on: string;
  location: "guard_house" | "sdsd";
};

/**
 * A found item shown as the paper tag SDSD ties to it: punched hole, item code,
 * and only the public details. Swings on its hole when hovered.
 */
export function FoundTag({
  item,
  className,
  style,
  compact = false,
}: {
  item: TagItem;
  className?: string;
  style?: CSSProperties;
  compact?: boolean;
}) {
  return (
    <article
      className={cx(
        "relative flex h-full flex-col overflow-hidden rounded-[18px] border border-brand-900/[0.08] bg-white pt-10",
        "[clip-path:polygon(22px_0,calc(100%-22px)_0,100%_22px,100%_100%,0_100%,0_22px)]",
        className,
      )}
      style={style}
    >
      <span className="tag-hole" aria-hidden />
      <div className={cx("flex flex-1 flex-col gap-3 px-5", compact ? "pb-4" : "pb-5")}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
            {item.category}
          </span>
          <span className="font-mono text-xs font-semibold tracking-wide text-brand-900/45">{item.code}</span>
        </div>
        <h3 className={cx("leading-snug font-bold text-brand-900", compact ? "text-base" : "text-lg")}>
          {item.public_summary}
        </h3>
        {!compact && (
          <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-brand-900/65">
            <div>
              <dt className="text-brand-900/45">Found</dt>
              <dd className="font-semibold text-brand-900/80">{formatDate(item.found_on)}</dd>
            </div>
            <div>
              <dt className="text-brand-900/45">Place</dt>
              <dd className="truncate font-semibold text-brand-900/80">{item.place_found}</dd>
            </div>
          </dl>
        )}
      </div>
      <footer
        className={cx(
          "flex items-center gap-2 border-t border-dashed border-tag-300 bg-tag-50 px-5 text-xs font-semibold",
          compact ? "py-2" : "py-2.5",
          item.location === "sdsd" ? "text-brand-700" : "text-sun-700",
        )}
      >
        <span className={cx("size-2 rounded-full", item.location === "sdsd" ? "bg-brand-500" : "bg-sun-400")} aria-hidden />
        {item.location === "sdsd" ? "Claim at the SDSD (OSDS) Office" : "At the guard house, moving to SDSD"}
      </footer>
    </article>
  );
}
