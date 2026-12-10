import { MapPin } from "lucide-react";

interface LeadAnswersProps {
  answers: Record<string, unknown>;
  details: string | null;
  locationText?: string;
  city?: string | null;
  postalCode?: string | null;
}

function prettyKey(k: string) {
  return k
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}

export default function LeadAnswers({
  answers,
  details,
  locationText,
  city,
  postalCode,
}: LeadAnswersProps) {
  const entries = Object.entries(answers ?? {});

  if (entries.length === 0 && !details && !locationText) {
    return null;
  }

  return (
    <div className="space-y-0">
      {/* Q&A rows */}
      {entries.length > 0 && (
        <div className="divide-y divide-border">
          {entries.map(([k, v]) => (
            <div key={k} className="px-4 py-3.5">
              <p className="text-sm text-muted-foreground mb-1">{prettyKey(k)}</p>
              <p className="text-base font-semibold text-foreground">{String(v)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Additional Details */}
      {details && (
        <div className="border-t border-border px-4 py-3.5">
          <p className="text-sm text-primary mb-1">Additional Details</p>
          <p className="text-base font-semibold text-foreground">{details}</p>
        </div>
      )}

      {/* Location section */}
      {locationText && (
        <section aria-labelledby="lead-location-heading" className="border-t border-border px-4 py-4">
          <h3 id="lead-location-heading" className="mb-2 text-base font-bold text-foreground">Location</h3>
          <p className="flex items-start gap-2 break-words text-sm font-medium text-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span translate="no" className="min-w-0">{[city, postalCode].filter(Boolean).join(", ") || locationText}</span>
          </p>
        </section>
      )}
    </div>
  );
}
