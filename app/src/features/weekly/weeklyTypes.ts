export interface DailyMinutes {
  date: string;
  minutes: number;
}
export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  completedCount: number;
  totalMinutes: number;
  totalDistance: number;
  streakDays: number;
  averageIntensity: number;
  dailyMinutes: DailyMinutes[];
  recommendation: string;
}
