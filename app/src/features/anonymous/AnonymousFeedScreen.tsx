import React, { useState } from "react";
import { Screen, useToast } from "@/components";
import { DemoPanel } from "../mock/DemoPanel";
import { EmptyState } from "../components/states/EmptyState";
import { LoadingState } from "../components/states/LoadingState";
import { ErrorState } from "../components/states/ErrorState";
import { useQuery } from "@tanstack/react-query";
import { useDemo } from "../mock/useDemo";
import { ReportModal } from "../report/ReportModal";
import { useReportUiStore } from "../report/reportStore";
import { getAnonymousFeed } from "./anonymousApi";
import { AnonymousCard } from "./AnonymousCard";

/** 仅用内容 ID 举报，匿名列表不接收对应用户 ID。 */
export function AnonymousFeedScreen({ demo = false }: { demo?: boolean }) {
  const { showToast } = useToast();
  const scenario = useDemo((state) => (demo ? state.read : undefined));
  const query = useQuery({
    queryKey: ["d", "anonymous", scenario ?? "server"],
    queryFn: () => getAnonymousFeed({ scenario }),
    retry: false,
    ...(scenario && scenario !== "success" ? { gcTime: 0 } : {}),
  });
  // 只有演示入口重置本地场景，普通模式始终重新请求 B。
  function retry() {
    if (scenario && scenario !== "success")
      useDemo.getState().change({ read: "success" });
    else void query.refetch();
  }
  const { reportTarget, setReportTarget } = useReportUiStore();
  const [done, setDone] = useState<{ id: string; message: string }>();
  return (
    <Screen
      title="匿名运动反馈"
      subtitle={
        demo
          ? "本地样本 · 仅供演示"
          : "仅显示审核过的匿名内容。你的私人反馈不会自动公开。"
      }
    >
      {query.isPending ? (
        <LoadingState label="正在加载匿名反馈…" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={retry} />
      ) : !query.data?.length ? (
        <EmptyState title="还没有匿名反馈" description="稍后再来看看大家的运动体验。" />
      ) : (
        query.data.map((post) => (
          <AnonymousCard
            key={post.id}
            post={post}
            notice={done?.id === post.id ? done.message : undefined}
            onReport={() => {
              setDone(undefined);
              setReportTarget({ targetType: "feedback", targetId: post.id });
            }}
          />
        ))
      )}
      {reportTarget?.targetType === "feedback" && (
        <ReportModal
          demo={demo}
          visible
          target={reportTarget}
          onClose={() => setReportTarget()}
          onSuccess={(message) => {
            showToast({ message, tone: "success" });
            setDone({ id: reportTarget.targetId, message });
            setReportTarget();
          }}
        />
      )}
      {demo && <DemoPanel />}
    </Screen>
  );
}
