import React, { useState } from "react";
import { Screen, useToast } from "@/components";
import { DemoPanel } from "../mock/DemoPanel";
import { EmptyState } from "../components/states/EmptyState";
import { LoadingState } from "../components/states/LoadingState";
import { ErrorState } from "../components/states/ErrorState";
import { useDemoQuery } from "../mock/useDemo";
import { ReportModal } from "../report/ReportModal";
import { useReportUiStore } from "../report/reportStore";
import { getAnonymousFeed } from "./anonymousApi";
import { AnonymousCard } from "./AnonymousCard";

/** 仅用内容 ID 举报，匿名列表不接收对应用户 ID。 */
export function AnonymousFeedScreen() {
  const { showToast } = useToast();
  const query = useDemoQuery("anonymous", getAnonymousFeed);
  const { reportTarget, setReportTarget } = useReportUiStore();
  const [done, setDone] = useState("");
  return (
    <Screen
      title="匿名运动反馈"
      subtitle="仅显示审核过的演示内容。你的私人反馈不会自动公开。"
    >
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
              setDone("");
              setReportTarget({ targetType: "feedback", targetId: post.id });
            }}
          />
        ))
      )}
      {reportTarget?.targetType === "feedback" && (
        <ReportModal
          visible
          target={reportTarget}
          onClose={() => setReportTarget()}
          onSuccess={() => {
            showToast({ message: "本地演示已记录举报", tone: "success" });
            setDone(reportTarget.targetId);
            setReportTarget();
          }}
        />
      )}
      {__DEV__ && <DemoPanel />}
    </Screen>
  );
}
