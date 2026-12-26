import React from 'react';
import { Text, View } from 'react-native';
import type { DailyMinutes } from './weeklyTypes';
/** 用原生 View 渲染轻量柱状图，空数组也安全显示。 */
export function WeeklyChart({ data }: { data: DailyMinutes[] }) {
  const max = Math.max(1, ...data.map((item) => Math.max(0, item.minutes)));
  if (!data.length)
    return (
      <Text style={{ color: '#64748B', paddingVertical: 20, textAlign: 'center' }}>
        暂无每日运动记录
      </Text>
    );
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: 142,
        paddingTop: 12,
      }}
    >
      {data.map((item, index) => {
        const height = Math.max(4, Math.min(92, (Math.max(0, item.minutes) / max) * 92));
        return (
          <View key={`${item.date}-${index}`} style={{ alignItems: 'center', flex: 1, gap: 6 }}>
            <Text style={{ color: '#64748B', fontSize: 10 }}>{item.minutes || ''}</Text>
            <View
              style={{
                height,
                width: '55%',
                backgroundColor: item.minutes ? '#2563EB' : '#E2E8F0',
                borderRadius: 6,
              }}
            />
            <Text style={{ color: '#64748B', fontSize: 11 }}>{item.date}</Text>
          </View>
        );
      })}
    </View>
  );
}
