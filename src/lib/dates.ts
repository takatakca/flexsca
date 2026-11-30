import { enCA, frCA } from "date-fns/locale";
import { getLanguage } from "@/lib/i18n";

/** Locale for dates written with the browser's own formatting: French (Canada) when the site is in French. */
export const dateLocale = () => (getLanguage() === "fr" ? "fr-CA" : "en-CA");
/** The same choice for date-fns `format`. */
export const dateFnsLocale = () => (getLanguage() === "fr" ? frCA : enCA);
