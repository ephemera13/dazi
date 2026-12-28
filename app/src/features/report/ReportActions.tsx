import React, { useState } from "react";
import { Text, View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { Button, useToast } from "@/components";
import { useStyles } from "../components/UI";
import { useWriteScenario } from "../mock/useDemo";
import { useReportUiStore } from "./reportStore";
import { ReportModal } from "./ReportModal";
import { BlockConfirmModal } from "./BlockConfirmModal";
import { blockUser } from "./reportApi";

/** 约练详情可举报或拉黑搭子，成功提示留在原记录上。 */
export function ReportActions({
  targetUserId,
  demo = false,
}: {
  targetUserId: string;
  demo?: boolean;
}) {
  const s = useStyles();
  const { showToast } = useToast();
  const ui = useReportUiStore();
  const [notice, setNotice] = useState("");
  const mode = useWriteScenario();
  const block = useMutation({
    mutationFn: (retry: boolean) =>
      blockUser(
        { targetUserId, blocked: true },
        demo ? { scenario: retry ? "success" : mode } : undefined,
      ),
    onSuccess: () => {
      ui.setBlockTarget();
      const message = demo
        ? "本地演示已拉黑，匹配结果不会改变。"
        : "已记录拉黑，当前匹配结果不会改变。";
      setNotice(message);
      showToast({ message, tone: "success" });
    },
  });
  const reporting =
    ui.reportTarget?.targetType === "user" && ui.reportTarget.targetId === targetUserId;
  return (
    <View>
      <View style={s.row}>
        <Button
          label="举报搭子"
          variant="text"
          onPress={() => {
            setNotice("");
            ui.setReportTarget({ targetType: "user", targetId: targetUserId });
          }}
        />
        <Button
          label={block.isSuccess ? "已拉黑" : "拉黑"}
          variant="text"
          disabled={block.isSuccess}
          onPress={() => {
            setNotice("");
            block.reset();
            ui.setBlockTarget({ targetUserId, blocked: true });
          }}
        />
      </View>
      {!!notice && (
        <Text accessibilityRole="alert" style={s.good}>
          {notice}
        </Text>
      )}
      {reporting && ui.reportTarget && (
        <ReportModal
          demo={demo}
          visible
          target={ui.reportTarget}
          onClose={() => ui.setReportTarget()}
          onSuccess={(message) => {
            ui.setReportTarget();
            setNotice(message);
            showToast({ message, tone: "success" });
          }}
        />
      )}
      {ui.blockTarget?.targetUserId === targetUserId && (
        <BlockConfirmModal
          visible
          loading={block.isPending}
          error={block.error?.message}
          onCancel={() => ui.setBlockTarget()}
          onConfirm={() => block.mutate(block.isError)}
        />
      )}
    </View>
  );
}
