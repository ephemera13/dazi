import React from 'react';
import { Text, View } from 'react-native';
import { Button, s, colors } from '../UI';
/** 后续替换为 A 提供的公共组件 */
export function ErrorState({
  message = '加载失败，请稍后重试。',
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <View accessibilityRole="alert" style={[s.card, { alignItems: 'center', paddingVertical: 36 }]}>
      <Text style={{ fontSize: 34, color: colors.error }}>⚠</Text>
      <Text style={s.body}>{message}</Text>
      <Button label="重试" onPress={onRetry} />
    </View>
  );
}
