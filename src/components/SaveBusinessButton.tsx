import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { isSaved, onSavedChange, toggleSaved, type SavedBusiness } from "@/lib/saved-businesses";

/** Saves a directory business on this device, or removes it. */
export default function SaveBusinessButton({ business, withLabel = false }: { business: Omit<SavedBusiness, "savedAt">; withLabel?: boolean }) {
  const [saved, setSaved] = useState(() => isSaved(business.slug));
  useEffect(() => onSavedChange(() => setSaved(isSaved(business.slug))), [business.slug]);
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button type="button" aria-pressed={saved} aria-label={withLabel ? undefined : saved ? "Remove from saved businesses" : "Save this business"}
      onClick={() => setSaved(toggleSaved(business))}
      className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-fx-xs border px-3 text-sm ${saved ? "border-primary bg-primary/10 text-primary" : "border-fx-line bg-white text-fx-secondary hover:border-primary hover:text-primary"}`}>
      <Icon className="size-5" aria-hidden="true" />{withLabel && (saved ? "Saved" : "Save")}
    </button>
  );
}
