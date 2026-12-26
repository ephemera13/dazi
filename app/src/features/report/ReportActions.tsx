import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { Button, s } from '../components/UI';
import { useWriteScenario } from '../mock/useDemo';
import { useReportUiStore } from './reportStore';
import { ReportModal } from './ReportModal';
import { BlockConfirmModal } from './BlockConfirmModal';
import { blockUser } from './reportApi';

/** 约练详情可举报或拉黑搭子，成功提示留在原记录上。 */
export function ReportActions({ targetUserId }: { targetUserId: string }) {
  const ui = useReportUiStore();
  const [notice, setNotice] = useState('');
  const mode = useWriteScenario();
  const block = useMutation({
    mutationFn: (retry: boolean) =>
      blockUser({ targetUserId, blocked: true }, { scenario: retry ? 'success' : mode }),
    onSuccess: () => {
      ui.setBlockTarget();
      setNotice('已拉黑这位搭子。');
    },
  });
  const reporting =
    ui.reportTarget?.targetType === 'user' && ui.reportTarget.targetId === targetUserId;
  return (
    <View>
      <View style={s.row}>
        <Button
          label="举报搭子"
          tone="link"
          onPress={() => {
            setNotice('');
            ui.setReportTarget({ targetType: 'user', targetId: targetUserId });
          }}
        />
        <Button
          label={block.isSuccess ? '已拉黑' : '拉黑'}
          tone="link"
          disabled={block.isSuccess}
          onPress={() => {
            setNotice('');
            block.reset();
            ui.setBlockTarget({ targetUserId, blocked: true });
          }}
        />
      </View>
      {!!notice && (
        <Text accessibilityRole="alert" style={{ color: '#047857' }}>
          {notice}
        </Text>
      )}
      {reporting && ui.reportTarget && (
        <ReportModal
          visible
          target={ui.reportTarget}
          onClose={() => ui.setReportTarget()}
          onSuccess={() => {
            ui.setReportTarget();
            setNotice('举报已提交，感谢你的反馈。');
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
