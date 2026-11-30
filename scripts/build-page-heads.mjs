// After `vite build`: gives each public page of deploy/page-heads.json its own first HTML, in English
// (dist/<page>/index.html) and in French (dist/<page>/index.fr.html, served for ?lang=fr by deploy/nginx.conf);
// the home page's copies are in dist/_home.
// The app is the same in every copy; only the title, description, addresses and language differ, so a
// link preview or a crawler that does not run scripts sees the right ones. Never fails the build.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pageHtml } from './page-heads.mjs';

try {
  if (!existsSync('dist/index.html') || !existsSync('deploy/page-heads.json')) { console.log('build-page-heads: nothing to do'); process.exit(0); }
  const template = readFileSync('dist/index.html', 'utf8');
  const heads = JSON.parse(readFileSync('deploy/page-heads.json', 'utf8'));
  let written = 0;
  for (const [path, languages] of Object.entries(heads)) {
    if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(path)) continue;
    // dist/index.html stays as it is: it is also what every other address receives (business pages, the
    // signed-in app), and those must not carry the home page's canonical address. The home page's own copy is in /_home.
    const folder = `dist${path === '/' ? '/_home' : path}`;
    mkdirSync(folder, { recursive: true });
    for (const [language, file] of [['en', 'index.html'], ['fr', 'index.fr.html']]) {
      const head = languages[language];
      if (!head?.title || !head?.description) continue;
      writeFileSync(`${folder}/${file}`, pageHtml(template, path, language, head));
      written++;
    }
  }
  console.log(`build-page-heads: ${written} files`);
} catch (error) {
  console.log(`build-page-heads: skipped (${error.message})`);
}
