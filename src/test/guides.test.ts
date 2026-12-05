import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import dictionary from "@/i18n/fr.json";
import { GUIDES } from "@/lib/guides";

const french = dictionary.strings as Record<string, string>;
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const heads = JSON.parse(readFileSync("deploy/page-heads.json", "utf8")) as Record<string, { en: { title: string }; fr: { title: string } }>;

describe("Service guides", () => {
  it("have unique addresses and a short summary", () => {
    expect(new Set(GUIDES.map(guide => guide.slug)).size).toBe(GUIDES.length);
    for (const guide of GUIDES) {
      expect(guide.slug).toMatch(/^[a-z0-9-]+$/);
      expect(guide.summary.length, guide.slug).toBeLessThanOrEqual(200);
      expect(guide.sections.length, guide.slug).toBeGreaterThanOrEqual(4);
    }
  });
  it("are complete in French", () => {
    for (const guide of GUIDES) {
      const texts = [guide.title, guide.summary, guide.cta.label, ...guide.sections.flatMap(section => [section.heading, ...section.paragraphs, ...section.list])];
      for (const text of texts) expect(french[text], `fr.json: ${text}`).toBeTruthy();
    }
  });
  it("are in the sitemap and have their own page head in both languages", () => {
    for (const path of ["/guides", ...GUIDES.map(guide => `/guides/${guide.slug}`)]) {
      expect(sitemap).toContain(`<loc>https://flexs.ca${path}</loc>`);
      expect(sitemap).toContain(`<loc>https://flexs.ca${path}?lang=fr</loc>`);
      expect(heads[path]?.en.title, path).toBeTruthy();
      expect(heads[path]?.fr.title, path).toBeTruthy();
    }
  });
  it("link a service guide to a service page that exists, and official sources by https", () => {
    for (const guide of GUIDES) {
      if (guide.service) expect(sitemap).toContain(`<loc>https://flexs.ca/services/${guide.service.slug}</loc>`);
      expect(guide.cta.to).toMatch(/^\/(post-job|services\/[a-z-]+)$/);
      for (const source of guide.sources) expect(source.url).toMatch(/^https:\/\/[a-z.-]+\.(gouv\.qc\.ca|org|ca|com)\//);
    }
  });
  it("carry no invented figures: no prices, percentages or ratings", () => {
    for (const guide of GUIDES) {
      const text = JSON.stringify(guide);
      expect(text, guide.slug).not.toMatch(/\$\s?\d|\d\s?%|\d(\.\d)?\s?(stars|\/\s?5)/i);
    }
  });
});
