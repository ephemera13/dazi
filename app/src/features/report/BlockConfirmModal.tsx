import React from "react";
import { Text, View } from "react-native";
import { Button, BottomSheet } from "@/components";
import { useStyles } from "../components/UI";
type Props = {
  visible: boolean;
  loading?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
};
/** 拉黑前说明影响，系统返回等同取消。 */
export function BlockConfirmModal({
  visible,
  loading = false,
  error,
  onCancel,
  onConfirm,
}: Props) {
  const s = useStyles();
  return (
    <BottomSheet
      visible={visible}
      title="确认拉黑这位搭子？"
      onClose={() => {
        if (!loading) onCancel();
      }}
      dismissPolicy={loading ? "processing" : "destructive"}
    >
      <Text style={s.body}>
        拉黑后，你可能不再与该用户匹配，也可能不再看到该用户的内容。
      </Text>
      {error && (
        <Text accessibilityRole="alert" style={s.danger}>
          {error}
        </Text>
      )}
      <View style={s.spread}>
        <Button label="取消" variant="secondary" disabled={loading} onPress={onCancel} />
        <Button
          label={error ? "重试" : "确认拉黑"}
          loading={loading}
          onPress={onConfirm}
        />
      </View>
    </BottomSheet>
  );
}
