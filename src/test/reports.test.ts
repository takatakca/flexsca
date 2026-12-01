import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  // `rpc` reads `this`, as the real client does: called without its client it throws.
  supabase: { rest: true, rpc(this: { rest?: boolean } | undefined, ...args: unknown[]) { if (!this?.rest) throw new TypeError("Cannot read properties of undefined (reading 'rest')"); return rpc(...args); } },
}));

import { adminReports, reportCounterpart } from "@/lib/reports";

describe("reports between customers and professionals", () => {
  beforeEach(() => rpc.mockReset());

  it("sends the report through the client, with the request and the professional", async () => {
    rpc.mockResolvedValue({ data: "id", error: null });
    await reportCounterpart("lead-1", "pro-1", "fraud", "details");
    expect(rpc).toHaveBeenCalledWith("report_counterpart", { p_lead_id: "lead-1", p_pro_id: "pro-1", p_reason: "fraud", p_details: "details" });
  });

  it("shows the backend's own message for a refusal it knows, a general one otherwise", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "You already reported this person" } });
    await expect(reportCounterpart("l", null, "other", "")).rejects.toThrow("You already reported this person");
    rpc.mockResolvedValue({ data: null, error: { code: "XX000", message: "internal detail" } });
    await expect(reportCounterpart("l", null, "other", "")).rejects.toThrow("The report could not be sent. Try again shortly.");
  });

  it("says so plainly when the backend has no reporting yet", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202", message: "Could not find the function" } });
    await expect(reportCounterpart("l", null, "other", "")).rejects.toThrow("Reports are not switched on yet");
  });

  it("reads the administrator's list through the client", async () => {
    rpc.mockResolvedValue({ data: [{ report_id: "r" }], error: null });
    expect(await adminReports()).toEqual([{ report_id: "r" }]);
  });
});
