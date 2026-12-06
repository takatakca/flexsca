import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderEmail } from "../../supabase/functions/_shared/emails";
import { smtpSettings } from "../../supabase/functions/_shared/smtp";

const lead = "11111111-2222-4333-8444-555555555555";

describe("notification emails", () => {
  it("confirms a request to the customer in French and English", () => {
    const mail = renderEmail({ kind: "request_received", lead_id: lead, payload: { service: "Plumbing", city: "Laval" } })!;
    expect(mail.subject).toBe("Nous avons reçu votre demande : Plumbing / We received your request: Plumbing");
    expect(mail.text).toContain("https://flexs.ca/my-requests");
    expect(mail.text.indexOf("Votre demande est publiée")).toBeLessThan(mail.text.indexOf("Your request is posted"));
    expect(mail.html).toContain('lang="fr"');
    expect(mail.html).toContain('lang="en"');
  });
  it("tells a professional about a new request and links to it", () => {
    const mail = renderEmail({ kind: "new_request", lead_id: lead, payload: { service: "Plumbing", city: "Laval", urgent: true } })!;
    expect(mail.text).toContain(`https://flexs.ca/app/leads/${lead}`);
    expect(mail.text).toContain("Elle est marquée urgente.");
    expect(mail.text).toContain("It is marked urgent.");
  });
  it("never reveals the customer's contact details or message", () => {
    const mail = renderEmail({ kind: "new_request", lead_id: lead, payload: { service: "Plumbing", city: "Laval", customer_email: "client@example.com", customer_phone: "5145550100", details: "secret" } })!;
    for (const body of [mail.subject, mail.text, mail.html]) { expect(body).not.toContain("client@example.com"); expect(body).not.toContain("5145550100"); expect(body).not.toContain("secret"); }
  });
  it("escapes text that came from a person and keeps it on one line", () => {
    const mail = renderEmail({ kind: "notification", lead_id: null, payload: { title: "<script>alert(1)</script>\nBcc: someone@example.com" } })!;
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.subject).not.toMatch(/[\r\n]/);
    const hostile = renderEmail({ kind: "request_received", lead_id: lead, payload: { service: "Plumbing\r\nBcc: x@example.com" } })!;
    expect(hostile.subject).not.toMatch(/[\r\n]/);
  });
  it("writes a known notice in French in the French half and in English in the English half", () => {
    const mail = renderEmail({ kind: "notification", lead_id: null, payload: { title: "A follow-up reminder is due" } })!;
    expect(mail.subject).toBe("C’est le moment de faire votre suivi / Time for your follow-up");
    expect(mail.text).toContain("Voir mes rappels : https://flexs.ca/app/reminders");
    expect(mail.html).toContain('href="https://flexs.ca/app/reminders"');
    expect(mail.text).toContain("Un rappel de suivi arrive à échéance");
    expect(mail.text).toContain("A follow-up reminder is due");
    expect(mail.text.indexOf("Un rappel de suivi")).toBeLessThan(mail.text.indexOf("A follow-up reminder is due"));
  });
  it("has French for every notice the database writes, in the app and in the emails", () => {
    const titles = new Set<string>();
    for (const file of readdirSync("supabase/migrations")) {
      const sql = readFileSync(`supabase/migrations/${file}`, "utf8");
      for (const statement of sql.matchAll(/INSERT INTO (?:public\.)?notifications\s*\([^)]*title[^)]*\)\s*VALUES\s*\(([^;]*)/gi))
        for (const literal of statement[1].matchAll(/'((?:[^']|'')+)'/g)) if (/^[A-Z].{8,}/.test(literal[1])) titles.add(literal[1].replace(/''/g, "'"));
      for (const assigned of sql.matchAll(/title\s*:=\s*(?:CASE[^;]*?THEN\s*)?'([^']+)'(?:\s*ELSE\s*'([^']+)')?/gi)) { titles.add(assigned[1]); if (assigned[2]) titles.add(assigned[2]); }
    }
    expect(titles.size).toBeGreaterThanOrEqual(7);
    const dictionary = JSON.parse(readFileSync("src/i18n/fr.json", "utf8")).strings as Record<string, string>;
    for (const title of titles) {
      expect(dictionary[title], `fr.json: ${title}`).toBeTruthy();
      const mail = renderEmail({ kind: "notification", lead_id: null, payload: { title } })!;
      expect(mail.text, `email: ${title}`).toContain(dictionary[title].slice(0, 160));
    }
  });
  it("ignores unknown events, empty notices and malformed request ids", () => {
    expect(renderEmail({ kind: "something", lead_id: null, payload: {} })).toBeNull();
    expect(renderEmail({ kind: "notification", lead_id: null, payload: { title: "  " } })).toBeNull();
    expect(renderEmail({ kind: "quote_received", lead_id: "../admin", payload: {} })!.text).toContain("https://flexs.ca/my-requests\n");
  });
  it("reads the SMTP settings and refuses what cannot work", () => {
    const env = (values: Record<string, string>) => (name: string) => values[name];
    expect(smtpSettings(env({})).ok).toBe(false);
    const good = smtpSettings(env({ SMTP_HOST: "mail.flexs.ca", SMTP_USER: "no-reply@flexs.ca", SMTP_PASSWORD: "x" }));
    expect(good).toEqual({ ok: true, from: "FLEXS <no-reply@flexs.ca>", transport: { host: "mail.flexs.ca", port: 465, secure: true, auth: { user: "no-reply@flexs.ca", pass: "x" } } });
    const alt = smtpSettings(env({ SMTP_HOST: "mail.flexs.ca", SMTP_USER: "u", SMTP_PASSWORD: "x", SMTP_PORT: "2525" }));
    expect(alt.ok && alt.transport.secure).toBe(false);
    for (const port of ["587", "25"]) {
      const blocked = smtpSettings(env({ SMTP_HOST: "mail.flexs.ca", SMTP_USER: "u", SMTP_PASSWORD: "x", SMTP_PORT: port }));
      expect(blocked.ok).toBe(false);
      expect(blocked.ok === false ? blocked.reason : "").toContain("cannot be reached");
    }
    expect(smtpSettings(env({ SMTP_HOST: "mail.flexs.ca/evil", SMTP_USER: "u", SMTP_PASSWORD: "x" })).ok).toBe(false);
    expect(smtpSettings(env({ SMTP_HOST: "mail.flexs.ca", SMTP_USER: "u", SMTP_PASSWORD: "x", EMAIL_FROM: "a\nBcc: b" })).ok).toBe(false);
  });
});
