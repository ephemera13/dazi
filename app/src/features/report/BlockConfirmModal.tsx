import React from 'react';
import { Text, View } from 'react-native';
import { Button, Sheet, s } from '../components/UI';
type Props = {
  visible: boolean;
  loading?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
};
/** 拉黑前说明影响，系统返回等同取消。 */
export function BlockConfirmModal({ visible, loading = false, error, onCancel, onConfirm }: Props) {
  return (
    <Sheet visible={visible} onClose={onCancel} busy={loading}>
      <Text style={s.head}>确认拉黑这位搭子？</Text>
      <Text style={s.body}>拉黑后，你可能不再与该用户匹配，也可能不再看到该用户的内容。</Text>
      {error && (
        <Text accessibilityRole="alert" style={s.danger}>
          {error}
        </Text>
      )}
      <View style={s.spread}>
        <Button label="取消" tone="quiet" disabled={loading} onPress={onCancel} />
        <Button
          label={error ? '重试' : '确认拉黑'}
          busy={loading}
          tone="danger"
          onPress={onConfirm}
        />
      </View>
    </Sheet>
  );
}
