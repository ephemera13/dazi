import { z } from 'zod';
import { weeklyReports } from './weeklyMock';
import type { WeeklyReport } from './weeklyTypes';
import { request, type Options } from '../mock/mockData';

const count = z.number().int().nonnegative();
export const weeklySchema = z.object({
  weekStart: z.iso.date(),
  weekEnd: z.iso.date(),
  completedCount: count,
  totalMinutes: count,
  totalDistance: z.number().nonnegative(),
  streakDays: count.max(7),
  averageIntensity: z.number().min(0).max(5),
  dailyMinutes: z.array(z.object({ date: z.string().min(1), minutes: count })).max(7),
  recommendation: z.string().min(1),
});
/** 一次运动和常规数据共用同一套请求状态。 */
export function getWeeklyReport(
  options: Options & { variant?: 'normal' | 'single' } = {},
): Promise<WeeklyReport> {
  return request(options, (mode) =>
    weeklySchema.parse(weeklyReports[mode === 'empty' ? 'empty' : (options.variant ?? 'normal')]),
  );
}
