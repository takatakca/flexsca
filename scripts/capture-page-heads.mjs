// Records the title and description each public page shows once it has loaded, in English and in French,
// into deploy/page-heads.json. The build then writes them into the page's first HTML (scripts/build-page-heads.mjs),
// so link previews and crawlers that do not run scripts see the right ones.
// Run by hand when pages or services change: CHROMIUM_PATH=/path/to/chromium node scripts/capture-page-heads.mjs [site]
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const site = (process.argv[2] || 'https://flexs.ca').replace(/\/$/, '');
const paths = [...new Set([...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/flexs\.ca([^<]*)<\/loc>/g)].map(m => m[1] || '/').filter(p => !p.includes('?')))].sort();
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'], proxy });
const heads = {};
for (const language of ['en', 'fr']) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: !!proxy });
  await context.addInitScript(value => localStorage.setItem('flexs.lang', value), language);
  const page = await context.newPage();
  for (const path of paths) {
    await page.goto(site + path, { waitUntil: 'networkidle', timeout: 45_000 });
    await page.waitForTimeout(700);
    const head = await page.evaluate(() => ({ title: document.title.trim(), description: (document.querySelector('meta[name="description"]')?.getAttribute('content') || '').trim() }));
    if (!head.title) throw new Error(`no title on ${path} (${language})`);
    (heads[path] ||= {})[language] = head;
  }
  await context.close();
}
await browser.close();
writeFileSync('deploy/page-heads.json', JSON.stringify(heads, null, 1) + '\n');
console.log(`capture-page-heads: ${paths.length} pages in two languages`);
