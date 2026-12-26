import React from 'react';
import { Text, View } from 'react-native';
import { Button, s } from '../UI';
interface Props {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}
/** 后续替换为 A 提供的公共组件 */
export function EmptyState({ title, description, actionLabel, onAction }: Props) {
  return (
    <View style={[s.card, { alignItems: 'center', paddingVertical: 36 }]}>
      <Text style={{ fontSize: 34 }}>🏃</Text>
      <Text style={s.head}>{title}</Text>
      <Text style={s.muted}>{description}</Text>
      {actionLabel && onAction && <Button label={actionLabel} onPress={onAction} />}
    </View>
  );
}
