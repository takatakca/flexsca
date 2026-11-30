import { afterEach, describe, expect, it } from "vitest";
import { format } from "date-fns";
import { dateFnsLocale, dateLocale } from "@/lib/dates";

describe("dates follow the language of the site", () => {
  afterEach(() => window.localStorage.clear());
  it("writes dates in French when the site is in French", () => {
    window.localStorage.setItem("flexs.lang", "fr");
    expect(dateLocale()).toBe("fr-CA");
    expect(format(new Date(2026, 10, 30, 16, 5), "PPp", { locale: dateFnsLocale() })).toMatch(/30 nov\. 2026/);
  });
  it("keeps Canadian English otherwise", () => {
    window.localStorage.setItem("flexs.lang", "en");
    expect(dateLocale()).toBe("en-CA");
    expect(format(new Date(2026, 10, 30, 16, 5), "PPp", { locale: dateFnsLocale() })).toMatch(/Nov 30, 2026/);
  });
});
