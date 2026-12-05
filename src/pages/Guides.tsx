import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, BookOpen, ExternalLink } from "lucide-react";
import SiteHeader from "@/components/fx/SiteHeader";
import SiteFooter from "@/components/fx/SiteFooter";
import { Button } from "@/components/ui/button";
import { GUIDES, GUIDES_UPDATED, type Guide } from "@/lib/guides";
import { useSeo } from "@/lib/seo";

const INDEX_DESCRIPTION = "Practical guides for hiring local professionals in Quebec: how to describe a project, compare quotes and check who you hire.";

function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-fx-ink">
      {items.map(([label, to], index) => <span key={label} className="flex items-center gap-3">{index > 0 && <span aria-hidden="true">/</span>}{to ? <Link to={to} className="hover:text-primary">{label}</Link> : <span aria-current="page">{label}</span>}</span>)}
    </nav>
  );
}

function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Link to={`/guides/${guide.slug}`} className="flex flex-col rounded-fx-xs border border-fx-line bg-white p-6 shadow-fx-card hover:border-primary">
      <span className="text-[13px] uppercase tracking-wide text-primary">{guide.service?.name ?? "General"}</span>
      <span className="mt-2 block text-xl leading-snug text-fx-ink">{guide.title}</span>
      <span className="mt-3 block grow text-sm leading-relaxed text-fx-secondary">{guide.summary}</span>
      <span className="mt-5 inline-flex items-center gap-2 text-sm text-primary"><span>Read the guide</span><ArrowRight className="size-4" aria-hidden="true" /></span>
    </Link>
  );
}

function GetQuotes() {
  return (
    <section className="bg-[hsl(var(--fx-callout))] px-gutter py-12 text-center">
      <h2 className="text-[28px] leading-tight text-fx-ink md:text-[36px]">Ready to get quotes?</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-fx-ink">Posting a request is free. Professionals reply with their quotes.</p>
      <Button asChild className="mt-6 h-11 rounded-fx-xs px-8 shadow-fx-button"><Link to="/post-job">Request quotes</Link></Button>
    </section>
  );
}

/** Service guides: the list (/guides) and one article (/guides/:slug, Figma frame 36:869). Content: src/lib/guides.ts. */
export default function Guides() {
  const { slug } = useParams();
  const guide = GUIDES.find(item => item.slug === slug);
  useEffect(() => { document.title = `${guide?.title ?? "Guides"} | FLEXS`; }, [guide]);
  useSeo({
    path: guide ? `/guides/${guide.slug}` : "/guides",
    description: guide?.summary ?? INDEX_DESCRIPTION,
    data: guide ? {
      "@context": "https://schema.org", "@type": "Article", headline: guide.title, description: guide.summary,
      dateModified: GUIDES_UPDATED, datePublished: GUIDES_UPDATED, inLanguage: ["en-CA", "fr-CA"],
      author: { "@type": "Organization", name: "FLEXS", url: "https://flexs.ca" },
      publisher: { "@type": "Organization", name: "FLEXS", url: "https://flexs.ca" },
      mainEntityOfPage: `https://flexs.ca/guides/${guide.slug}`,
    } : null,
  });

  let content;
  if (!slug) {
    content = (
      <>
        <section className="bg-gradient-to-r from-[hsl(var(--fx-hero-from))] via-[hsl(var(--fx-hero-via))] to-[hsl(var(--fx-hero-to))] px-gutter py-14 text-center md:py-20">
          <BookOpen className="mx-auto size-12 text-primary" strokeWidth={1.25} aria-hidden="true" />
          <h1 className="mt-4 text-[32px] leading-tight text-fx-ink md:text-[48px]">Guides</h1>
          <p className="mx-auto mt-3 max-w-xl text-lg text-fx-ink">Plain advice for hiring a professional in Quebec</p>
          <p className="mx-auto mt-2 max-w-xl text-sm text-fx-secondary">Written by the FLEXS team. No sponsored content.</p>
        </section>
        <section className="mx-auto max-w-5xl px-gutter py-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{GUIDES.map(item => <GuideCard key={item.slug} guide={item} />)}</div>
        </section>
      </>
    );
  } else if (guide) {
    const others = GUIDES.filter(item => item !== guide).slice(0, 3);
    content = (
      <>
        <section className="mx-auto max-w-5xl px-gutter py-8">
          <Crumbs items={[["Guides", "/guides"], [guide.title]]} />
          <div className="mt-8 md:grid md:grid-cols-[1fr_250px] md:gap-12">
            <article className="min-w-0">
              <p className="text-[13px] uppercase tracking-wide text-primary">{guide.service?.name ?? "Guide"}</p>
              <h1 className="mt-2 text-[30px] leading-tight text-fx-ink md:text-[44px]">{guide.title}</h1>
              <p className="mt-4 flex flex-wrap gap-x-2 text-sm text-fx-secondary"><span>By the FLEXS team</span><span aria-hidden="true">·</span><time dateTime={GUIDES_UPDATED}>Updated 5 December 2026</time></p>
              <p className="mt-6 text-lg leading-relaxed text-fx-ink">{guide.summary}</p>
              {guide.sections.map((section, index) => (
                <section key={section.heading} id={`section-${index + 1}`} className="mt-10 scroll-mt-24">
                  <h2 className="text-2xl leading-snug text-fx-ink">{section.heading}</h2>
                  {section.paragraphs.map(text => <p key={text} className="mt-3 leading-relaxed text-fx-secondary">{text}</p>)}
                  {section.list.length > 0 && <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-fx-secondary">{section.list.map(text => <li key={text}>{text}</li>)}</ul>}
                </section>
              ))}
              {guide.sources.length > 0 && (
                <section className="mt-10 rounded-fx-xs border border-fx-line bg-fx-sunken p-6">
                  <h2 className="text-xl text-fx-ink">Official sources</h2>
                  <p className="mt-2 text-sm text-fx-secondary">These organisations publish the rules and registers mentioned in this guide.</p>
                  <ul className="mt-3 space-y-2">
                    {guide.sources.map(source => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noopener noreferrer" title="Opens in a new tab" className="inline-flex items-center gap-2 text-primary hover:underline">
                          <span translate={source.name === "Health Canada" ? undefined : "no"}>{source.name}</span><ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <p className="mt-8 text-sm text-fx-secondary">This guide gives general information. It is not legal advice.</p>
              <Button asChild className="mt-6 h-11 rounded-fx-xs px-6"><Link to={guide.cta.to}>{guide.cta.label}<ArrowRight className="ml-2 size-4" aria-hidden="true" /></Link></Button>
            </article>
            <aside className="mt-12 md:mt-0">
              <nav aria-label="In this guide" className="md:sticky md:top-24 md:border-l md:border-fx-secondary md:pl-6">
                <h2 className="text-lg text-fx-ink">In this guide</h2>
                <ul className="mt-3 space-y-2.5">{guide.sections.map((section, index) => <li key={section.heading}><a href={`#section-${index + 1}`} className="text-sm text-primary hover:underline">{section.heading}</a></li>)}</ul>
                <Link to="/guides" className="mt-6 inline-block text-sm text-fx-ink underline underline-offset-4 hover:text-primary">All guides</Link>
              </nav>
            </aside>
          </div>
        </section>
        <section className="bg-fx-sunken px-gutter py-12">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-[28px] text-fx-ink">More guides</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">{others.map(item => <GuideCard key={item.slug} guide={item} />)}</div>
          </div>
        </section>
      </>
    );
  } else {
    content = (
      <section className="mx-auto max-w-3xl space-y-4 px-gutter py-14">
        <h1 className="text-[28px] text-fx-ink">This guide is unavailable</h1>
        <p className="text-fx-secondary">Choose one of the current guides.</p>
        <Button asChild className="rounded-fx-xs"><Link to="/guides">All guides</Link></Button>
      </section>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        {content}
        <GetQuotes />
      </main>
      <SiteFooter />
    </div>
  );
}
