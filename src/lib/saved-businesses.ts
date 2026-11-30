/** Businesses a visitor saved from the directory. Kept on the device only: no account, nothing sent to the server. */
export type SavedBusiness = { slug: string; name: string; city: string; trade: string; savedAt: string };

const KEY = "flexs.saved-businesses";
export const MAX_SAVED = 50;
const EVENT = "flexs:saved-businesses";

const valid = (item: unknown): item is SavedBusiness => {
  const row = item as SavedBusiness;
  return !!row && typeof row.slug === "string" && !!row.slug && typeof row.name === "string" && typeof row.city === "string" && typeof row.trade === "string";
};

export function readSaved(): SavedBusiness[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(valid).slice(0, MAX_SAVED) : [];
  } catch { return []; }
}

function write(list: SavedBusiness[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_SAVED))); } catch { /* private window or full storage: the list simply does not persist */ }
  window.dispatchEvent(new Event(EVENT));
}

export const isSaved = (slug: string) => readSaved().some(item => item.slug === slug);

/** Adds the business at the top, or removes it when already saved. Returns whether it is saved afterwards. */
export function toggleSaved(business: Omit<SavedBusiness, "savedAt">): boolean {
  const list = readSaved();
  if (list.some(item => item.slug === business.slug)) { write(list.filter(item => item.slug !== business.slug)); return false; }
  write([{ slug: business.slug, name: business.name, city: business.city, trade: business.trade, savedAt: new Date().toISOString() }, ...list]);
  return true;
}

export const clearSaved = () => write([]);

/** Calls back when the list changes, in this tab or another one. */
export function onSavedChange(callback: () => void): () => void {
  const storage = (event: StorageEvent) => { if (event.key === KEY) callback(); };
  window.addEventListener(EVENT, callback); window.addEventListener("storage", storage);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", storage); };
}
