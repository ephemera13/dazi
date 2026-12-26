import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
/** 后续替换为 A 提供的公共组件。 */
export function LoadingState({ label = '正在加载…' }: { label?: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      style={{ alignItems: 'center', justifyContent: 'center', padding: 36, gap: 12 }}
    >
      <ActivityIndicator size="large" color="#2563EB" />
      <Text style={{ color: '#64748B' }}>{label}</Text>
    </View>
  );
}
