// Shared rules for calls placed through the phone provider. Pure functions, covered by src/test/calls.test.ts.

/** Area codes that share the +1 prefix but are Caribbean, Atlantic or Pacific destinations, billed at international rates. */
const OUTSIDE_CANADA_AND_US = new Set("242 246 264 268 284 340 345 441 473 649 658 664 670 671 684 721 758 767 784 787 809 829 849 868 869 876 939".split(" "));

/**
 * Accepts only ordinary Canadian and US numbers and returns them as +1XXXXXXXXXX.
 * Premium-rate (900, 976), special prefixes and +1 destinations outside Canada and the
 * United States are refused, so a call can never be sent to a number that bills at a high rate.
 */
export function northAmericanNumber(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const digits = input.replace(/[^\d]/g, "");
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (national.length !== 10) return null;
  const area = national.slice(0, 3), exchange = national.slice(3, 6);
  if (!/^[2-9]\d{2}$/.test(area) || !/^[2-9]\d{2}$/.test(exchange)) return null;
  if (area === "900" || area === "976" || exchange === "976" || /^(\d)\1\1$/.test(area) && area !== "888" && area !== "877" && area !== "866" && area !== "855" && area !== "844" && area !== "833") return null;
  if (area[1] === "1" && area[2] === "1") return null; // 211, 311, 411, 911…
  if (OUTSIDE_CANADA_AND_US.has(area)) return null;
  return `+1${national}`;
}

const escapeXml = (value: string) => value.replace(/[<>&'"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]!));

/** What the professional hears, then the bridge to the customer. Thirty minutes at most; nothing is recorded. */
export function bridgeTwiml(customerNumber: string, callerId: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Say language="fr-CA">Appel FLEXS. Nous vous mettons en communication avec votre client.</Say><Say language="en-CA">FLEXS call. Connecting you to your customer.</Say><Dial callerId="${escapeXml(callerId)}" timeout="25" timeLimit="1800"><Number>${escapeXml(customerNumber)}</Number></Dial></Response>`;
}

/** Twilio call states mapped to the states kept in lead_calls. */
export function callState(providerStatus: string): string | null {
  return ({ queued: "queued", initiated: "queued", ringing: "ringing", "in-progress": "in_progress", completed: "completed", busy: "busy", "no-answer": "no_answer", failed: "failed", canceled: "canceled" } as Record<string, string>)[providerStatus] ?? null;
}

/** Twilio signs each webhook: HMAC-SHA1 of the full URL followed by every form field, sorted by name. */
export async function twilioSignature(authToken: string, url: string, params: Record<string, string>): Promise<string> {
  const data = url + Object.keys(params).sort().map(key => key + params[key]).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(authToken), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  let binary = ""; for (const byte of signature) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Constant-time comparison, so a wrong signature reveals nothing through timing. */
export function sameSignature(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Six random digits for a confirmation text message. */
export function sixDigits(): string {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(value).padStart(6, "0");
}

/** A code is stored only as SHA-256 of the server secret, the account and the code, so the database never holds it in clear. */
export async function codeHash(secret: string, userId: string, code: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${secret}:${userId}:${code}`)));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

const sayBoth = (french: string, english: string) => `<Say language="fr-CA">${escapeXml(french)}</Say><Say language="en-CA">${escapeXml(english)}</Say>`;
const xml = (inner: string) => `<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`;

/** The FLEXS line answers and asks for the six-digit connection code; three tries, then it hangs up. */
export function askCodeTwiml(actionUrl: string, attempt: number): string {
  const prompt = attempt === 1
    ? sayBoth("Bienvenue chez FLEXS. Entrez votre code de connexion à six chiffres.", "Welcome to FLEXS. Enter your six digit connection code.")
    : sayBoth("Ce code n'est pas valide pour ce téléphone. Essayez de nouveau.", "That code is not valid for this phone. Try again.");
  return xml(`<Gather input="dtmf" numDigits="6" timeout="10" action="${escapeXml(`${actionUrl}?attempt=${attempt}`)}" method="POST">${prompt}</Gather>${sayBoth("Au revoir.", "Goodbye.")}<Hangup/>`);
}

/** The caller is one of the two people of that code: connect them. The other side sees the FLEXS number. Nothing is recorded. */
export function connectTwiml(dialNumber: string, callerId: string, statusUrl: string): string {
  return xml(`${sayBoth("Nous vous mettons en communication.", "Connecting you now.")}<Dial callerId="${escapeXml(callerId)}" timeout="25" timeLimit="1800" action="${escapeXml(statusUrl)}" method="POST"><Number>${escapeXml(dialNumber)}</Number></Dial>`);
}

/** Refusal: the phone is not the one on the account, the code is wrong, or too many tries. Says nothing about which. */
export function refuseTwiml(): string {
  return xml(`${sayBoth("Cet appel ne peut pas être connecté. Appelez avec le téléphone inscrit à votre compte FLEXS et vérifiez votre code.", "This call cannot be connected. Call from the phone on your FLEXS account and check your code.")}<Hangup/>`);
}
