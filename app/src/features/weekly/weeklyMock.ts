import type { WeeklyReport } from "./weeklyTypes";

/** 从七日时长计算总量、连续天数和本周建议，演示数据每天至多一次。 */
function build(
  minutes: number[],
  totalDistance: number,
  averageIntensity: number,
): WeeklyReport {
  const completedCount = minutes.filter((n) => n > 0).length;
  const totalMinutes = minutes.reduce((a, b) => a + b, 0);
  let run = 0,
    streakDays = 0;
  for (const n of minutes) {
    run = n ? run + 1 : 0;
    streakDays = Math.max(run, streakDays);
  }
  const recommendation = !completedCount
    ? "完成一次约练后生成周报"
    : completedCount === 1
      ? "已经完成第一次约练。下周可以再约一次轻松散步，找到舒服的节奏。"
      : "本周每次平均运动约 " +
        Math.round(totalMinutes / completedCount) +
        " 分钟。下周可以保持这个时长，两次约练之间留一天休息。";
  return {
    weekStart: "2026-12-21",
    weekEnd: "2026-12-27",
    completedCount,
    totalMinutes,
    totalDistance,
    streakDays,
    averageIntensity,
    dailyMinutes: minutes.map((n, i) => ({
      date: "周" + "一二三四五六日"[i],
      minutes: n,
    })),
    recommendation,
  };
}
export const weeklyReports = {
  normal: build([25, 0, 35, 0, 20, 25, 0], 7.2, 2.3),
  single: build([0, 0, 20, 0, 0, 0, 0], 1.4, 1.5),
  empty: build([0, 0, 0, 0, 0, 0, 0], 0, 0),
};
