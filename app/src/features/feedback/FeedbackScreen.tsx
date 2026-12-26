import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getFeedbackList, submitFeedback } from './feedbackApi';
import { partnerIds } from './feedbackMock';
import type { FeedbackPayload, FeedbackRecord } from './feedbackTypes';
import { FeedbackForm } from './FeedbackForm';
import { useDemoQuery, useWriteScenario } from '../mock/useDemo';
import { Button, Chip, Page, s } from '../components/UI';
import { EmptyState } from '../components/states/EmptyState';
import { LoadingState } from '../components/states/LoadingState';
import { ErrorState } from '../components/states/ErrorState';
import { ReportActions } from '../report/ReportActions';

const states = { completed: '已完成', cancelled: '已取消', missed: '未履约' };
interface Props {
  onWeekly?: () => void;
  roomId?: string;
}
/** 从房间进入时只选对应记录，防止给错误的搭子提交评分。 */
export function FeedbackScreen({ onWeekly, roomId }: Props) {
  const client = useQueryClient();
  const query = useDemoQuery('feedback', getFeedbackList);
  const [selected, setSelected] = useState<string>();
  const mode = useWriteScenario();
  const mutation = useMutation({
    mutationFn: ({ payload, retry }: { payload: FeedbackPayload; retry: boolean }) =>
      submitFeedback(payload, { scenario: retry ? 'success' : mode }),
    onSuccess: (updated) => {
      client.setQueryData<FeedbackRecord[]>(query.key, (rows) =>
        rows?.map((r) => (r.id === updated.id ? updated : r)),
      );
      void client.invalidateQueries({ queryKey: ['d', 'feedback'], refetchType: 'none' });
    },
  });
  const rows = query.data ?? [];
  const row = selected
    ? rows.find((r) => r.id === selected)
    : roomId
      ? rows.find((r) => r.roomId === roomId)
      : rows[0];
  return (
    <Page>
      <Text style={s.title}>履约反馈</Text>
      {query.isPending ? (
        <LoadingState label="正在读取约练记录…" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={query.retry} />
      ) : !row ? (
        <EmptyState title="暂时没有约练记录" description="完成一次约练后，就可以在这里留下反馈。" />
      ) : (
        <>
          <View style={s.row}>
            {rows.map((item) => (
              <Chip
                key={item.id}
                selected={item.id === row.id}
                label={
                  item.activityType +
                  ' · ' +
                  (item.status === 'completed'
                    ? item.submittedAt
                      ? '已提交'
                      : '待反馈'
                    : states[item.status])
                }
                disabled={mutation.isPending}
                onPress={() => {
                  if (item.id !== row.id) {
                    setSelected(item.id);
                    mutation.reset();
                  }
                }}
              />
            ))}
          </View>
          <View style={s.card}>
            <View style={s.spread}>
              <Text style={s.head}>{row.activityType}</Text>
              <Text
                style={{
                  color: row.status === 'completed' ? '#047857' : '#92400E',
                  fontWeight: '700',
                }}
              >
                {states[row.status]}
              </Text>
            </View>
            <Text style={s.body}>搭子 · {row.partnerName}</Text>
            <Text style={s.muted}>
              {row.status === 'completed' ? '完成时间' : '约练时间'} · {row.completedAt}
            </Text>
            {partnerIds[row.roomId] && (
              <ReportActions key={row.id} targetUserId={partnerIds[row.roomId]} />
            )}
          </View>
          {row.status !== 'completed' ? (
            <View style={[s.card, s.warning]}>
              <Text style={s.body}>这次约练{states[row.status]}，无需填写评分。</Text>
            </View>
          ) : row.submittedAt ? (
            <View style={[s.card, s.good]}>
              <Text accessibilityRole="alert" style={s.head}>
                {mutation.data?.id === row.id ? '反馈提交成功，感谢你的分享！' : '已提交反馈'}
              </Text>
              <Text style={s.body}>评分 · {row.rating} 星</Text>
              {row.tags.length > 0 && <Text style={s.body}>{row.tags.join(' · ')}</Text>}
              {!!row.comment && <Text style={s.body}>{row.comment}</Text>}
              {onWeekly && <Button label="查看周报" onPress={onWeekly} />}
            </View>
          ) : (
            <FeedbackForm
              key={row.id}
              id={row.id}
              loading={mutation.isPending}
              error={mutation.error?.message}
              onSubmit={(payload) => mutation.mutate({ payload, retry: mutation.isError })}
            />
          )}
        </>
      )}
    </Page>
  );
}
