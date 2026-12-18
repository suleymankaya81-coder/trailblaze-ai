import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  lookup: vi.fn(),
  eq: vi.fn(),
  select: vi.fn(),
  from: vi.fn(),
  rpc: vi.fn(),
  upsert: vi.fn(),
}));

// Exercise the real validator and handler without the HTTP transport wrapper.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (parse: (input: unknown) => unknown) => ({
      handler: (handler: (ctx: { data: unknown }) => unknown) =>
        (input: { data: unknown }) => handler({ data: parse(input.data) }),
    }),
  }),
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: mocks.from, rpc: mocks.rpc },
}));

import { saveTripPlan } from "@/lib/plans/savePlan.functions";
import { captureLead } from "@/lib/leads/leads.functions";

const id = "00000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.resetAllMocks();
  const query = { select: mocks.select, eq: mocks.eq, maybeSingle: mocks.lookup };
  mocks.select.mockReturnValue(query);
  mocks.eq.mockReturnValue(query);
  mocks.from.mockImplementation((table: string) =>
    table === "destinations" ? query : { upsert: mocks.upsert },
  );
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.upsert.mockResolvedValue({ error: null });
});

describe.each(["plan", "lead"] as const)("%s destination visibility", (kind) => {
  const call = () => kind === "plan"
    ? saveTripPlan({ data: { email: "visitor@example.com", destinationSlug: "sample" } })
    : captureLead({ data: { email: "visitor@example.com", destinationId: id } });
  const message = kind === "plan"
    ? "Could not save this plan. Please try again."
    : "Could not save your email. Please try again.";

  it.each(["unpublished", "missing"])("rejects %s without writing or revealing existence", async () => {
    mocks.lookup.mockResolvedValue({ data: null, error: null });
    await expect(call()).rejects.toThrow(message);
    expect(mocks.eq).toHaveBeenCalledWith("status", "published");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it("fails closed if the visibility lookup fails", async () => {
    mocks.lookup.mockResolvedValue({ data: { id }, error: { message: "private detail" } });
    await expect(call()).rejects.toThrow(message);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it("preserves successful submissions for published destinations", async () => {
    mocks.lookup.mockResolvedValue({ data: { id }, error: null });
    await expect(call()).resolves.toEqual({ ok: true });
    expect(mocks.select).toHaveBeenCalledWith("id");
    expect(mocks.eq).toHaveBeenCalledWith(kind === "plan" ? "slug" : "id", kind === "plan" ? "sample" : id);
    expect(mocks.eq).toHaveBeenCalledWith("status", "published");
    if (kind === "plan") {
      expect(mocks.rpc).toHaveBeenCalledWith("save_trip_plan", {
        p_email: "visitor@example.com", p_destination_slug: "sample",
      });
    } else {
      expect(mocks.upsert).toHaveBeenCalledWith(
        { email: "visitor@example.com", destination_id: id, session_id: null },
        { onConflict: "email,destination_id", ignoreDuplicates: true },
      );
    }
  });
});