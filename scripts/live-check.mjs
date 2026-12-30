// Read-only check of the public website in a real browser. Writes nothing to the database.
// Usage: node scripts/live-check.mjs [https://flexs.ca]
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';

const base = (process.argv[2] || process.env.WEBSITE_URL || 'https://flexs.ca').replace(/\/$/, '');
const executablePath = process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium.executablePath());
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'], proxy });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: !!proxy });
const failures = [];
const fail = (what, why) => { failures.push(`${what}: ${why}`); console.log(`FAIL ${what}: ${why}`); };

// 1. Every public page answers, shows one heading, fits the window and throws no script error.
const pages = ['/', '/support', '/post-job', '/services', '/services/plumbing', '/directory', '/pro', '/about', '/help', '/help/credits', '/guides', '/guides/compare-quotes', '/terms', '/privacy', '/cookies', '/press', '/affiliates', '/auth/login', '/auth/welcome', '/auth/forgot-password'];
for (const route of pages) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`); });
  const response = await page.goto(base + route, { waitUntil: 'networkidle', timeout: 60000 }).catch(error => { errors.push(error.message); return null; });
  const info = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, text: document.body.innerText.length, extra: document.documentElement.scrollWidth - window.innerWidth, notFound: /Page not found/i.test(document.body.innerText) }));
  if (!response || response.status() !== 200) fail(route, `status ${response?.status()}`);
  else if (info.notFound) fail(route, 'shows the not-found page');
  else if (info.h1 !== 1) fail(route, `${info.h1} main headings`);
  else if (info.text < 80) fail(route, 'almost empty');
  else if (info.extra > 0) fail(route, `overflows sideways by ${info.extra}px`);
  else if (errors.length) fail(route, errors[0].slice(0, 160));
  else console.log(`OK   ${route}`);
  await page.close();
}

// 2. Signed-out visitors are sent to sign-in, never shown a private page.
for (const route of ['/my-requests', '/app/leads', '/app/admin']) {
  const page = await context.newPage();
  await page.goto(base + route, { waitUntil: 'networkidle', timeout: 60000 });
  if (!new URL(page.url()).pathname.startsWith('/auth/')) fail(route, `signed-out visitor stays on ${page.url()}`); else console.log(`OK   ${route} asks to sign in`);
  await page.close();
}

// An emailed reminder opened in a signed-out browser keeps its destination at login.
const reminderPage = await context.newPage();
try {
  await reminderPage.goto(base + '/app/reminders', { waitUntil: 'domcontentloaded' });
  await reminderPage.waitForURL(url => url.pathname === '/auth/login' && url.searchParams.get('next') === '/app/reminders');
  await reminderPage.getByLabel('Password', { exact: true }).waitFor();
  console.log('OK   reminder email opens sign-in and keeps the return to reminders');
} catch {
  fail('reminder email', 'the sign-in form or return to reminders is missing');
} finally {
  await reminderPage.close();
}

// 3. The host itself: security headers present, a missing build file is a real 404, hidden files are not served.
try {
  const home = await context.request.get(base + '/', { maxRedirects: 3 });
  const headers = home.headers();
  // The build writes the policy into the page, so it protects visitors whatever the host sends.
  if (/http-equiv="Content-Security-Policy" content="[^"]*script-src 'self'/.test(await home.text())) console.log('OK   the page carries its own content security policy');
  else fail('page', 'the content security policy is missing from the page itself');
  for (const name of ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'strict-transport-security']) {
    if (!headers[name]) fail('host', `the ${name} header is missing: the site is not served with the configuration in deploy/nginx.conf`);
  }
  const missing = await context.request.get(base + '/assets/this-file-does-not-exist.js');
  if (missing.status() !== 404) fail('host', `a missing build file answers ${missing.status()} instead of 404`);
  const hidden = await context.request.get(base + '/.htaccess');
  if (hidden.status() === 200 && !(await hidden.text()).includes('<div id="root">')) fail('host', 'the hidden file .htaccess is served to visitors');
  if (!failures.some(line => line.startsWith('host'))) console.log('OK   host sends security headers, answers 404 for missing files, hides hidden files');
} catch (error) { fail('host', String(error.message).split('\n')[0].slice(0, 160)); }

// 3b. First HTML of the pages (what link previews and crawlers that run no script read): a public page has its own
// title in both languages, and a page without a copy of its own does not borrow the home page's canonical address.
try {
  const service = await (await context.request.get(base + '/services/plumbing')).text();
  const serviceFr = await (await context.request.get(base + '/services/plumbing?lang=fr')).text();
  const other = await (await context.request.get(base + '/business/a-page-without-its-own-copy')).text();
  if (!/<title>Plumbing[^<]*FLEXS<\/title>/.test(service) || !service.includes('rel="canonical" href="https://flexs.ca/services/plumbing"')) fail('first html', 'the service page is sent with the home page title');
  else if (!/<html lang="fr">/.test(serviceFr) || !serviceFr.includes('rel="canonical" href="https://flexs.ca/services/plumbing?lang=fr"')) fail('first html', 'the French service page is not sent in French');
  else if (other.includes('rel="canonical"')) fail('first html', 'a page without its own copy carries a canonical address');
  else console.log('OK   public pages are sent with their own title, in English and in French');
} catch (error) { fail('first html', String(error.message).split('\n')[0].slice(0, 160)); }

// 3c. Which commit is being served. With EXPECTED_SHA set, anything else is a failure.
const expected = process.env.EXPECTED_SHA?.trim().toLowerCase();
try {
  const served = (await (await context.request.get(`${base}/version.json?check=${Date.now()}`)).json()).commit;
  if (expected && served !== expected) fail('version', `the site serves ${served}, expected ${expected}`);
  else console.log(`OK   served commit: ${served}`);
} catch {
  if (expected) fail('version', 'no readable /version.json: the served commit cannot be proven');
  else console.log('NOTE served commit: not published by this build');
}

// 4. The directory finds businesses, and the request wizard opens.
const page = await context.newPage();
try {
  await page.goto(`${base}/directory?city=Laval&trade=Plumbing`, { waitUntil: 'networkidle', timeout: 60000 });
  const found = await page.getByRole('link', { name: /View profile/ }).count();
  if (found === 0) fail('directory', 'no business listed for plumbing in Laval'); else console.log(`OK   directory lists ${found} businesses for plumbing in Laval`);
  await page.goto(`${base}/services/plumbing`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.getByRole('button', { name: /Get Started/i }).first().click();
  await page.locator('[role="dialog"] h2').first().waitFor({ timeout: 15000 });
  console.log('OK   request wizard opens with its first question');
} catch (error) { fail('interaction', String(error.message).split('\n')[0].slice(0, 160)); }
await browser.close();

console.log(failures.length ? `\n${failures.length} problem(s) on ${base}` : `\nAll live checks passed on ${base}`);
process.exit(failures.length ? 1 : 0);
