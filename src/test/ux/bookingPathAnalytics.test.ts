// C4: the site already runs GA4 (gtag via src/lib/analytics.ts); each booking-path click sends exactly one
// `booking_path_click` event with the block and partner, and nothing when gtag is absent (no new event layer).
import { afterEach, describe, expect, it, vi } from "vitest";
import { trackBookingPath } from "@/components/destination/BookingPath";

afterEach(() => vi.unstubAllGlobals());
describe("booking_path_click", () => {
  it("one event per click through the existing gtag layer", () => {
    const gtag = vi.fn();
    vi.stubGlobal("window", { gtag });
    trackBookingPath("nav:flights", "aviasales");
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "booking_path_click", { block: "nav:flights", partner: "aviasales", transport_type: "beacon" });
  });
  it("no gtag → nothing is sent and nothing is created", () => {
    const w: Record<string, unknown> = {};
    vi.stubGlobal("window", w);
    trackBookingPath("steps:3", "vrbo");
    expect(w.gtag).toBeUndefined();
    expect(w.dataLayer).toBeUndefined();
  });
});
