import React, { useState } from 'react';
import { Text } from 'react-native';
import { Page, s } from '../components/UI';
import { EmptyState } from '../components/states/EmptyState';
import { LoadingState } from '../components/states/LoadingState';
import { ErrorState } from '../components/states/ErrorState';
import { useDemoQuery } from '../mock/useDemo';
import { ReportModal } from '../report/ReportModal';
import { useReportUiStore } from '../report/reportStore';
import { getAnonymousFeed } from './anonymousApi';
import { AnonymousCard } from './AnonymousCard';

/** 仅用内容 ID 举报，匿名列表不接收对应用户 ID。 */
export function AnonymousFeedScreen() {
  const query = useDemoQuery('anonymous', getAnonymousFeed);
  const { reportTarget, setReportTarget } = useReportUiStore();
  const [done, setDone] = useState('');
  return (
    <Page>
      <Text style={s.title}>匿名运动反馈</Text>
      <Text style={s.muted}>这里仅展示匿名搭子的运动体验。</Text>
      {query.isPending ? (
        <LoadingState label="正在加载匿名反馈…" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={query.retry} />
      ) : !query.data?.length ? (
        <EmptyState title="还没有匿名反馈" description="稍后再来看看大家的运动体验。" />
      ) : (
        query.data.map((post) => (
          <AnonymousCard
            key={post.id}
            post={post}
            reported={done === post.id}
            onReport={() => {
              setDone('');
              setReportTarget({ targetType: 'feedback', targetId: post.id });
            }}
          />
        ))
      )}
      {reportTarget?.targetType === 'feedback' && (
        <ReportModal
          visible
          target={reportTarget}
          onClose={() => setReportTarget()}
          onSuccess={() => {
            setDone(reportTarget.targetId);
            setReportTarget();
          }}
        />
      )}
    </Page>
  );
}
