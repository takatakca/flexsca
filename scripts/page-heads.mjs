// Writes one page's title, description, addresses and language into the app's first HTML.
// Pure text work, shared by the build step (scripts/build-page-heads.mjs) and its test.
const SITE = 'https://flexs.ca';
const attribute = value => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** `path` is the page ("/services/plumbing"), `language` "en" or "fr", `head` its { title, description }. */
export function pageHtml(template, path, language, head) {
  const english = SITE + path;
  const french = `${english}?lang=fr`;
  const url = language === 'fr' ? french : english;
  const content = (html, pattern, value) => html.replace(pattern, (_, start, end) => `${start}${attribute(value)}${end}`);
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${text(head.title)}</title>`);
  html = content(html, /(<meta name="description" content=")[^"]*(")/, head.description);
  html = content(html, /(<meta property="og:title" content=")[^"]*(")/, head.title);
  html = content(html, /(<meta name="twitter:title" content=")[^"]*(")/, head.title);
  html = content(html, /(<meta property="og:description" content=")[^"]*(")/, head.description);
  html = content(html, /(<meta name="twitter:description" content=")[^"]*(")/, head.description);
  html = content(html, /(<meta property="og:url" content=")[^"]*(")/, url);
  html = content(html, /(<meta property="og:locale" content=")[^"]*(")/, language === 'fr' ? 'fr_CA' : 'en_CA');
  if (language === 'fr') html = html.replace(/<html lang="en">/, '<html lang="fr">');
  const links = [`<link rel="canonical" href="${attribute(url)}">`, `<link rel="alternate" hreflang="en-CA" href="${attribute(english)}">`, `<link rel="alternate" hreflang="fr-CA" href="${attribute(french)}">`, `<link rel="alternate" hreflang="x-default" href="${attribute(english)}">`];
  return html.replace(/<\/head>/, `  ${links.join('\n  ')}\n</head>`);
}
