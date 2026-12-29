import { z } from "zod";

const publicEnvSchema = z.object({
  EXPO_PUBLIC_API_BASE_URL: z.url().default("http://127.0.0.1:8000"),
});

export const publicEnv = publicEnvSchema.parse({
  EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
});
