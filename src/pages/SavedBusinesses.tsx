import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import SiteHeader from "@/components/fx/SiteHeader";
import SiteFooter from "@/components/fx/SiteFooter";
import { Button } from "@/components/ui/button";
import SaveBusinessButton from "@/components/SaveBusinessButton";
import { translate } from "@/lib/i18n";
import { clearSaved, onSavedChange, readSaved } from "@/lib/saved-businesses";

/** The visitor's saved businesses. The list lives on this device only. */
export default function SavedBusinesses() {
  const [list, setList] = useState(readSaved);
  useEffect(() => { document.title = "Saved businesses | FLEXS"; return onSavedChange(() => setList(readSaved())); }, []);
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-3xl px-gutter py-8">
        <Link to="/directory" className="text-sm text-primary">← Business directory</Link>
        <h1 className="mt-4 text-[28px] leading-tight text-fx-ink md:text-[36px]">Saved businesses</h1>
        <p className="mt-2 text-fx-secondary">Businesses you saved from the directory. The list is kept on this device only.</p>
        {!list.length
          ? <div className="mt-6 rounded-fx-md bg-fx-soft p-6"><p className="text-fx-secondary">You have not saved any business yet. Open the directory and use the bookmark on a business.</p><Button asChild className="mt-4 h-[50px] rounded-fx-xs px-6 text-base"><Link to="/directory">Open the directory</Link></Button></div>
          : <>
            <ul className="mt-6 grid gap-4">
              {list.map(item => (
                <li key={item.slug} className="flex items-center justify-between gap-3 rounded-fx-xs border border-fx-line bg-white p-4 shadow-fx-card">
                  <div className="min-w-0">
                    <Link to={`/business/${item.slug}`} translate="no" className="break-words text-lg text-primary hover:underline">{item.name}</Link>
                    <p className="mt-1 flex items-center gap-2 text-sm text-fx-secondary"><MapPin className="size-4 shrink-0" aria-hidden="true" />{item.city}, QC · {item.trade}</p>
                  </div>
                  <SaveBusinessButton business={item} />
                </li>
              ))}
            </ul>
            <Button variant="outline" className="mt-6 rounded-fx-xs" onClick={() => { if (window.confirm(translate("Remove every saved business from this device?"))) clearSaved(); }}>Clear the list</Button>
          </>}
      </main>
      <SiteFooter />
    </div>
  );
}
