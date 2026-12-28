import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { BottomSheet, Button } from "@/components";
import { Chip, useStyles } from "../components/UI";
import { useWriteScenario } from "../mock/useDemo";
import { submitReport } from "./reportApi";
import { REPORT_REASONS, type ReportPayload } from "./reportTypes";
type Props = {
  visible: boolean;
  demo?: boolean;
  target: Pick<ReportPayload, "targetType" | "targetId">;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

/** 按目标挂载表单，取消时销毁输入，失败时保留内容。 */
export function ReportModal({
  visible,
  target,
  onClose,
  onSuccess,
  demo = false,
}: Props) {
  const s = useStyles();
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const mode = useWriteScenario();
  const mutation = useMutation({
    mutationFn: ({ payload, retry }: { payload: ReportPayload; retry: boolean }) =>
      submitReport(payload, demo ? { scenario: retry ? "success" : mode } : undefined),
    onSuccess: (result) =>
      onSuccess(
        result.duplicate
          ? demo
            ? "本地已记录过该举报。"
            : "你已举报过该目标，无需重复提交。"
          : demo
            ? "举报已在本地记录，未发送至平台。"
            : "举报已提交。",
      ),
  });
  const busy = mutation.isPending;
  function send() {
    if (!reason || busy) return;
    mutation.mutate({
      payload: { ...target, reason, description: description.trim() || undefined },
      retry: mutation.isError,
    });
  }
  return (
    <BottomSheet
      visible={visible}
      title="举报内容"
      onClose={() => {
        if (!busy) onClose();
      }}
      dismissPolicy={busy ? "processing" : reason || description ? "unsaved" : "normal"}
    >
      <Text style={s.muted}>请选择举报原因（必选）</Text>
      <View style={s.row}>
        {REPORT_REASONS.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={reason === item}
            disabled={busy}
            onPress={() => setReason(item)}
          />
        ))}
      </View>
      <TextInput
        accessibilityLabel="补充说明"
        placeholder="补充说明（选填）"
        multiline
        editable={!busy}
        style={s.field}
        maxLength={200}
        value={description}
        onChangeText={(text) => setDescription(text.slice(0, 200))}
      />
      <Text style={[s.muted, { textAlign: "right" }]}>{description.length}/200</Text>
      {mutation.isError && (
        <Text accessibilityRole="alert" style={s.danger}>
          {mutation.error.message}
        </Text>
      )}
      <Button
        label={mutation.isError ? "重试" : "提交举报"}
        disabled={!reason}
        fullWidth
        loading={busy}
        onPress={send}
      />
    </BottomSheet>
  );
}
