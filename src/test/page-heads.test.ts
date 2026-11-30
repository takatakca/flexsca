import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shortDescription } from "@/lib/seo";
import { pageHtml } from "../../scripts/page-heads.mjs";

const template = readFileSync("index.html", "utf8");
const heads = JSON.parse(readFileSync("deploy/page-heads.json", "utf8")) as Record<string, Record<"en" | "fr", { title: string; description: string }>>;

describe("first HTML of the public pages", () => {
  it("has a title and a description of its own for every page of the sitemap, in both languages", () => {
    const pages = [...readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/flexs\.ca([^<]*)<\/loc>/g)].map(m => m[1] || "/").filter(p => !p.includes("?"));
    expect(pages.length).toBeGreaterThan(50);
    const home = heads["/"];
    for (const page of pages) {
      const head = heads[page];
      expect(head, page).toBeTruthy();
      for (const language of ["en", "fr"] as const) {
        expect(head[language].title.length, `${page} ${language}`).toBeGreaterThan(5);
        expect(head[language].description.length, `${page} ${language}`).toBeGreaterThan(40);
        expect(head[language].description.length, `${page} ${language}`).toBeLessThanOrEqual(200);
        if (page !== "/") expect(head[language].description, `${page} ${language}`).not.toBe(home[language].description);
      }
      expect(head.fr.description, page).not.toBe(head.en.description);
    }
  });
  it("writes the page's own title, description, addresses and language, and nothing a text could break out of", () => {
    const html = pageHtml(template, "/services/plumbing", "fr", { title: 'Plomberie "pro" <b> | FLEXS', description: 'Soumissions & "devis" <script>' }) as string;
    expect(html).toContain('<html lang="fr">');
    expect(html).toContain("<title>Plomberie \"pro\" &lt;b&gt; | FLEXS</title>");
    expect(html).toContain('<meta name="description" content="Soumissions &amp; &quot;devis&quot; &lt;script&gt;"');
    expect(html).toContain('<link rel="canonical" href="https://flexs.ca/services/plumbing?lang=fr">');
    expect(html).toContain('hreflang="en-CA" href="https://flexs.ca/services/plumbing"');
    expect(html).toContain('<meta property="og:locale" content="fr_CA"');
    expect(html).not.toContain("<script>");
    expect(html.match(/<title>/g)).toHaveLength(1);
    const english = pageHtml(template, "/pro", "en", heads["/pro"].en) as string;
    expect(english).toContain('<html lang="en">');
    expect(english).toContain('<link rel="canonical" href="https://flexs.ca/pro">');
    expect(english).toContain('<div id="root"></div>');
  });
  it("cuts a long description at a sentence", () => {
    expect(shortDescription("Short.")).toBe("Short.");
    const long = `${"First sentence that is long enough to stand alone as a description of the page. ".repeat(2)}${"x".repeat(200)}`;
    expect(shortDescription(long).endsWith("page.")).toBe(true);
    expect(shortDescription("y".repeat(400))).toHaveLength(198);
  });
});
