import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ServiceFlowModal from "@/components/customer/ServiceFlowModal";

vi.mock("@/lib/location", () => ({ loadCities: async () => [], matchCities: () => [] }));
vi.mock("@/lib/lead-intake", () => ({ submitLead: vi.fn(), contactSchema: {} }));

describe("Questionnaire navigation", () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    render(<MemoryRouter>
      <ServiceFlowModal categoryId="test" categorySlug="test" categoryName="Test" onClose={() => {}}
        questions={["First", "Second", "Third"].map(label => ({
          id: label, label, required: true, type: "radio", options: ["A", "B"], hasOther: true,
        }))} />
    </MemoryRouter>);
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  const choose = (name: string) => fireEvent.click(screen.getByRole("radio", { name }));
  const tick = () => act(() => { vi.advanceTimersByTime(300); });

  it("advances once when Continue is used during the automatic delay", () => {
    choose("A");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    tick();
    expect(screen.getByRole("heading", { name: "Second" })).toBeTruthy();
    choose("B");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    tick();
    expect(screen.getByRole("heading", { name: "First" })).toBeTruthy();
  });

  it("honors a revised answer and cancels auto-advance when leaving", () => {
    choose("A");
    choose("B");
    tick();
    expect(screen.getByRole("heading", { name: "Second" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("radio", { name: "B" }).getAttribute("aria-checked")).toBe("true");
    choose("A");
    fireEvent.keyDown(document, { key: "Escape" });
    tick();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("heading", { name: "First" })).toBeTruthy();
  });
});
