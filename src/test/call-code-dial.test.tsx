import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CallCodeDial from "@/components/CallCodeDial";
import { dialUri } from "@/lib/account-phone";

describe("dialling the FLEXS number with a connection code", () => {
  it("builds a phone link that dials, waits and keys in the code", () => {
    expect(dialUri("+15145550100", "123456")).toBe("tel:+15145550100,,123456");
  });

  it("builds nothing from a wrong number or code", () => {
    expect(dialUri("5145550100", "123456")).toBeNull();
    expect(dialUri("+15145550100", "12345")).toBeNull();
    expect(dialUri("+15145550100", "12345a")).toBeNull();
    expect(dialUri(null, "123456")).toBeNull();
  });

  it("offers the link at once and draws the QR code only when asked", async () => {
    const { container } = render(<CallCodeDial line="+15145550100" code="123456" />);
    expect(screen.getByRole("link", { name: "Dial with the code included" }).getAttribute("href")).toBe("tel:+15145550100,,123456");
    expect(container.querySelector("svg[role=img]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Show a QR code/ }));
    await waitFor(() => expect(screen.getByRole("img", { name: /QR code that dials/ })).toBeTruthy());
    // A QR code is at least 21 modules wide, with three corner markers: many dark squares.
    expect(container.querySelectorAll("svg[role=img] rect").length).toBeGreaterThan(200);
    fireEvent.click(screen.getByRole("button", { name: "Hide the QR code" }));
    expect(container.querySelector("svg[role=img]")).toBeNull();
  });

  it("shows nothing when the number is not valid", () => {
    const { container } = render(<CallCodeDial line="" code="123456" />);
    expect(container.innerHTML).toBe("");
  });
});
