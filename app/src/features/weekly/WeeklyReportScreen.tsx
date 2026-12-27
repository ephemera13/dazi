import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Screen, WeeklyReportCard } from "@/components";
import { useAppStore } from "@/stores/use-app-store";
import { DEMO_USER_ID } from "@/lib/state-api";
import { getWeeklyReport, getStateHistory } from "./weeklyApi";
import type { WeeklyReport } from "./weeklyTypes";
import { WeeklyChart } from "./WeeklyChart";
import { useStyles } from "../components/UI";
import { useDemo, useDemoQuery } from "../mock/useDemo";
import { DemoPanel } from "../mock/DemoPanel";
import { EmptyState } from "../components/states/EmptyState";
import { LoadingState } from "../components/states/LoadingState";
import { ErrorState } from "../components/states/ErrorState";

interface Props {
  demo?: boolean;
  onAnonymous?: () => void;
  onPrivacy?: () => void;
}
/** 授权前不加载或回显个人周报、状态历史。 */
export function WeeklyReportScreen({ demo = false, onAnonymous, onPrivacy }: Props) {
  const granted = useAppStore((state) => state.privacyDecision === "granted");
  return (
    <Screen
      title="运动周报"
      subtitle={demo ? "本地样本 · 仅供演示" : "回顾这一周，找到舒服的节奏。"}
    >
      {demo ? (
        <LocalWeek />
      ) : granted ? (
        <>
          <ServerWeek />
          <History />
        </>
      ) : (
        <EmptyState
          title="先确认隐私授权"
          description="开启授权后可查看本周运动和近七日状态。"
          actionLabel="管理隐私授权"
          onAction={onPrivacy}
        />
      )}
      {onAnonymous && <Button fullWidth label="查看匿名反馈" onPress={onAnonymous} />}
    </Screen>
  );
}

function ServerWeek() {
  const query = useQuery({
    queryKey: ["d", "weekly", DEMO_USER_ID],
    queryFn: () => getWeeklyReport(),
    retry: false,
  });
  if (query.isPending) return <LoadingState label="正在生成本周报告…" />;
  if (query.isError)
    return (
      <ErrorState
        title="周报加载失败"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  return <Summary report={query.data} />;
}

function LocalWeek() {
  const variant = useDemo((state) => state.single) ? "single" : "normal";
  const query = useDemoQuery(
    "local-week",
    (options) => getWeeklyReport({ ...options, variant }),
    variant,
  );
  return (
    <>
      {query.isPending ? (
        <LoadingState label="正在生成本周报告…" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={query.retry} />
      ) : (
        query.data && <Summary report={query.data} />
      )}
      <DemoPanel weekly />
    </>
  );
}

function Summary({ report: r }: { report: WeeklyReport }) {
  const s = useStyles();
  if (!r.completedCount)
    return <EmptyState title="本周还没有运动记录" description="完成一次约练后生成周报" />;
  return (
    <>
      <WeeklyReportCard
        style={s.inset}
        title={r.weekStart + " 至 " + r.weekEnd}
        summary={"本周完成 " + r.completedCount + " 次约练"}
        completed={[
          { label: "总时长", value: r.totalMinutes + " 分钟" },
          { label: "总距离", value: r.totalDistance + " km" },
          { label: "连续打卡", value: r.streakDays + " 天" },
          { label: "平均强度", value: r.averageIntensity.toFixed(1) + " / 5" },
        ]}
        adjustment={r.recommendation}
      />
      <Card style={s.card}>
        <Text style={s.head}>每日运动时长（分钟）</Text>
        <WeeklyChart data={r.dailyMinutes} />
      </Card>
    </>
  );
}

/** 趋势失败只重试历史请求，保留已经返回的周报告。 */
function History() {
  const s = useStyles();
  const query = useQuery({
    queryKey: ["d", "history", DEMO_USER_ID, 7],
    queryFn: getStateHistory,
    retry: false,
  });
  if (query.isPending) return <LoadingState label="正在读取近七日状态…" />;
  if (query.isError)
    return (
      <ErrorState
        title="状态趋势加载失败"
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  if (!query.data.length)
    return <EmptyState title="暂无历史状态" description="积累状态记录后可在这里回顾。" />;
  return (
    <Card style={s.card}>
      <Text style={s.head}>近七日元气趋势（分）</Text>
      <WeeklyChart
        data={query.data.map((p) => ({
          date: p.date.slice(5).replace("-", "/"),
          minutes: p.energy_score,
        }))}
      />
      {query.data.map((p) => (
        <View key={p.date} style={s.spread}>
          <Text style={s.body}>
            {p.date.slice(5)} · {p.energy_score} 分
          </Text>
          <Text style={s.muted}>
            睡眠 {p.sleep_hours} 小时 · {p.steps} 步
          </Text>
        </View>
      ))}
    </Card>
  );
}
