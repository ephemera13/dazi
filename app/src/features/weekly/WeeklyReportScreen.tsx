import React from 'react';
import { Text, View } from 'react-native';
import { getWeeklyReport } from './weeklyApi';
import { WeeklyChart } from './WeeklyChart';
import { Button, Page, s, colors } from '../components/UI';
import { useDemo, useDemoQuery } from '../mock/useDemo';
import { EmptyState } from '../components/states/EmptyState';
import { LoadingState } from '../components/states/LoadingState';
import { ErrorState } from '../components/states/ErrorState';

/** 五个周指标与日分布，空周也可进入匿名聚合页。 */
export function WeeklyReportScreen({ onAnonymous }: { onAnonymous?: () => void }) {
  const variant = useDemo((state) => state.single) ? 'single' : 'normal';
  const query = useDemoQuery(
    'weekly',
    (options) => getWeeklyReport({ ...options, variant }),
    variant,
  );
  const report = query.data;
  return (
    <Page>
      <Text style={s.title}>本周运动周报</Text>
      {query.isPending ? (
        <LoadingState label="正在生成本周报告…" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={query.retry} />
      ) : (
        report && (
          <>
            <Text style={s.muted}>
              {report.weekStart} 至 {report.weekEnd}
            </Text>
            {!report.completedCount ? (
              <EmptyState title="本周还没有运动记录" description="完成一次约练后生成周报" />
            ) : (
              <>
                <View style={[s.card, { backgroundColor: colors.primary }]}>
                  <Text style={{ color: 'white', fontWeight: '600' }}>本周完成约练</Text>
                  <Text style={{ color: 'white', fontSize: 38, fontWeight: '800' }}>
                    {report.completedCount} 次
                  </Text>
                </View>
                <View style={[s.row, { gap: 16 }]}>
                  {[
                    ['总时长', report.totalMinutes + ' 分钟'],
                    ['总距离', report.totalDistance + ' km'],
                    ['连续打卡', report.streakDays + ' 天'],
                    ['平均强度', report.averageIntensity.toFixed(1) + ' / 5'],
                  ].map(([label, value]) => (
                    <View key={label} style={[s.card, { flexGrow: 1, flexBasis: '42%' }]}>
                      <Text style={s.muted}>{label}</Text>
                      <Text style={s.head}>{value}</Text>
                    </View>
                  ))}
                </View>
                <View style={s.card}>
                  <Text style={s.head}>每日运动时长（分钟）</Text>
                  <WeeklyChart data={report.dailyMinutes} />
                </View>
                <View style={[s.card, s.good]}>
                  <Text style={s.head}>本周建议</Text>
                  <Text style={s.body}>{report.recommendation}</Text>
                </View>
              </>
            )}
            {onAnonymous && <Button label="查看匿名反馈" onPress={onAnonymous} />}
          </>
        )
      )}
    </Page>
  );
}
