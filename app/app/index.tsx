import React from 'react';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Chip, Page, s } from '../src/features/components/UI';
import { scenarios } from '../src/features/mock/mockData';
import { useDemo } from '../src/features/mock/useDemo';

const labels = {
  success: '正常',
  empty: '空数据',
  loading: '慢加载',
  error: '网络错误',
  timeout: '超时',
  invalid: '字段缺失',
};
/** 临时演示入口，读写开关各自独立。 */
export default function DemoHome() {
  const router = useRouter();
  const { read, write, single, change } = useDemo();
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <Page>
        <View className="gap-2 py-3">
          <Text className="font-bold text-primary">元气运动搭子</Text>
          <Text className="text-3xl font-bold text-ink">运动后的这一周</Text>
        </View>
        <View style={s.card}>
          <View style={s.spread}>
            <Text style={s.head}>校园慢跑</Text>
            <Text style={{ color: '#047857' }}>已完成</Text>
          </View>
          <Text style={s.muted}>12 月 25 日 · 与小禾一起完成约练</Text>
          <Button
            label="进入履约反馈"
            onPress={() => router.push({ pathname: '/feedback', params: { roomId: 'room-101' } })}
          />
          <View style={s.spread}>
            <Button tone="quiet" label="查看周报" onPress={() => router.push('/weekly')} />
            <Button tone="quiet" label="匿名反馈" onPress={() => router.push('/anonymous')} />
          </View>
        </View>
        <View style={s.card}>
          <Text style={s.head}>演示场景</Text>
          <Text style={s.muted}>页面数据</Text>
          <View style={s.row}>
            {scenarios.map((key) => (
              <Chip
                key={key}
                label={labels[key]}
                selected={read === key}
                onPress={() => change({ read: key })}
              />
            ))}
          </View>
          <Text style={s.muted}>周报样本</Text>
          <View style={s.row}>
            {[false, true].map((value) => (
              <Chip
                key={String(value)}
                selected={single === value}
                label={value ? '仅一次运动' : '常规周'}
                onPress={() => change({ single: value, read: 'success' })}
              />
            ))}
          </View>
          <Text style={s.muted}>提交反馈、举报或拉黑</Text>
          <View style={s.row}>
            {scenarios.map((key) => (
              <Chip
                key={key}
                label={key === 'empty' ? '空响应' : labels[key]}
                selected={write === key}
                onPress={() => change({ write: key })}
              />
            ))}
          </View>
          <Text style={s.muted}>
            重新进入页面后生效。发生错误时，点重试可演示恢复。重新加载应用可还原演示记录。
          </Text>
        </View>
      </Page>
    </SafeAreaView>
  );
}
