import { z } from "zod";

import { publicEnv } from "@/lib/env";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiRequestOptions<TSchema extends z.ZodType> = Omit<
  RequestInit,
  "body"
> & {
  body?: unknown;
  schema: TSchema;
};

export async function apiRequest<TSchema extends z.ZodType>(
  path: string,
  { body, schema, headers, ...init }: ApiRequestOptions<TSchema>,
): Promise<z.infer<TSchema>> {
  const requestHeaders = new Headers(headers);

  if (!requestHeaders.has("Accept")) {
    requestHeaders.set("Accept", "application/json");
  }

  if (!requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${publicEnv.EXPO_PUBLIC_API_BASE_URL}${path}`, {
    ...init,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    throw new ApiError(`请求未完成（${response.status}）`, response.status);
  }

  const payload: unknown = await response.json();
  return schema.parse(payload);
}
