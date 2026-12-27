import { z } from "zod";
import { DEMO_USER_ID, stateResultSchema } from "@/lib/state-api";
import { requestData } from "../api";
import { request, type Options } from "../mock/mockData";
import { weeklyReports } from "./weeklyMock";

const count = z.number().int().nonnegative();
const metrics = {
  weekStart: z.iso.date(),
  weekEnd: z.iso.date(),
  completedCount: count,
  totalMinutes: count,
  totalDistance: z.number().nonnegative(),
  streakDays: count.max(7),
  averageIntensity: z.number().min(0).max(5),
  recommendation: z.string().min(1),
};
export const weeklySchema = z.object({
  ...metrics,
  dailyMinutes: z.array(z.object({ date: z.string().min(1), minutes: count })).length(7),
});
const dto = z.object({
  user_id: z.literal(DEMO_USER_ID),
  week_start: metrics.weekStart,
  week_end: metrics.weekEnd,
  completed_count: count,
  total_minutes: count,
  total_distance_km: metrics.totalDistance,
  streak_days: metrics.streakDays,
  average_intensity: metrics.averageIntensity,
  daily_minutes: z.array(count).length(7),
  recommendation: metrics.recommendation,
});
const historySchema = z
  .array(
    z.object({
      date: z.iso.date(),
      energy_score: z.number().min(0).max(100),
      level: stateResultSchema.shape.level,
      sleep_hours: z.number().min(0).max(24),
      steps: count,
    }),
  )
  .max(7);
export type HistoryPoint = z.infer<typeof historySchema>[number];
const userQuery = "user_id=" + encodeURIComponent(DEMO_USER_ID);

/** 联调只映射 B 的聚合结果。显式传入演示场景才使用本地样本。 */
export async function getWeeklyReport(
  options: Options & { variant?: "normal" | "single" } = {},
) {
  if (options.scenario || options.variant)
    return request(options, (mode) =>
      weeklySchema.parse(
        weeklyReports[mode === "empty" ? "empty" : (options.variant ?? "normal")],
      ),
    );
  const data = await requestData("reports/weekly?" + userQuery, dto);
  return weeklySchema.parse({
    weekStart: data.week_start,
    weekEnd: data.week_end,
    completedCount: data.completed_count,
    totalMinutes: data.total_minutes,
    totalDistance: data.total_distance_km,
    streakDays: data.streak_days,
    averageIntensity: data.average_intensity,
    dailyMinutes: data.daily_minutes.map((minutes, i) => ({
      date: "周" + "一二三四五六日".charAt(i),
      minutes,
    })),
    recommendation: data.recommendation,
  });
}

/** 近七个历史日与自然周分开渲染，不能按索引合并。 */
export function getStateHistory() {
  return requestData("state/history?" + userQuery + "&days=7", historySchema);
}
