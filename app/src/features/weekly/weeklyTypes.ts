import type { z } from "zod";
import type { weeklySchema } from "./weeklyApi";
export type WeeklyReport = z.infer<typeof weeklySchema>;
export type DailyMinutes = WeeklyReport["dailyMinutes"][number];
