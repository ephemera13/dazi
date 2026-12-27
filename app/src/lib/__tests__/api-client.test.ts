import { z } from "zod";

import { ApiError, apiRequest } from "@/lib/api-client";

describe("apiRequest", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("validates a successful response with Zod", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: "ok" }),
    }) as unknown as typeof fetch;

    const result = await apiRequest("/health", {
      schema: z.object({ status: z.literal("ok") }),
    });

    expect(result).toEqual({ status: "ok" });
  });

  it("throws a typed error for non-success responses", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
    }) as unknown as typeof fetch;

    await expect(
      apiRequest("/health", {
        schema: z.object({ status: z.string() }),
      }),
    ).rejects.toEqual(expect.any(ApiError));
  });
});
