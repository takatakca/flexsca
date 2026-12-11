import { describe, expect, it } from "vitest";
import { decodeVapidPublicKey, isSafePushPath, pushNotificationCopy } from "@/lib/web-push";

describe("Web Push safety and copy", () => {
  it("accepts only internal FLEXS destinations", () => {
    expect(isSafePushPath("/app/leads")).toBe(true);
    expect(isSafePushPath("/app/notifications")).toBe(true);
    expect(isSafePushPath("/app/reminders")).toBe(true);
    for (const path of ["https://attacker.example/", "//attacker.example", "/settings", null, 12]) {
      expect(isSafePushPath(path)).toBe(false);
    }
  });

  it("decodes only uncompressed P-256 VAPID public keys", () => {
    const bytes = new Uint8Array(65);
    bytes[0] = 4;
    for (let i = 1; i < bytes.length; i++) bytes[i] = i;
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const key = btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    expect([...decodeVapidPublicKey(key)]).toEqual([...bytes]);
    for (const malformed of ["not-a-key", "%%%", "", "A".repeat(86), "A".repeat(88)]) {
      expect(() => decodeVapidPublicKey(malformed)).toThrow("Invalid VAPID public key.");
    }
  });

  it("uses generic French and English event copy", () => {
    expect(pushNotificationCopy("message", "fr-CA")).toEqual({
      title: "Nouveau message FLEXS",
      body: "Ouvrez FLEXS pour consulter votre mise à jour.",
    });
    expect(pushNotificationCopy("new_lead", "en-CA").body).toBe("A new request matches your services.");
    expect(pushNotificationCopy("reminder", "fr")).toMatchObject({ title: "Rappel FLEXS à échéance" });
  });
});
