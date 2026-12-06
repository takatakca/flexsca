import { describe, expect, it } from "vitest";
import { shouldShowBrowserAlert } from "@/lib/browser-notifications";

describe("browser alerts", () => {
  it("requires an increase in unread notifications", () => {
    expect(shouldShowBrowserAlert(2, 2, "granted", true, "hidden")).toBe(false);
    expect(shouldShowBrowserAlert(3, 2, "granted", true, "hidden")).toBe(false);
    expect(shouldShowBrowserAlert(null, 1, "granted", true, "hidden")).toBe(false);
  });

  it("requires explicit enablement, granted permission and a hidden tab", () => {
    expect(shouldShowBrowserAlert(1, 2, "granted", true, "hidden")).toBe(true);
    expect(shouldShowBrowserAlert(1, 2, "granted", false, "hidden")).toBe(false);
    expect(shouldShowBrowserAlert(1, 2, "denied", true, "hidden")).toBe(false);
    expect(shouldShowBrowserAlert(1, 2, "default", true, "hidden")).toBe(false);
    expect(shouldShowBrowserAlert(1, 2, "unsupported", true, "hidden")).toBe(false);
    expect(shouldShowBrowserAlert(1, 2, "granted", true, "visible")).toBe(false);
  });
});
