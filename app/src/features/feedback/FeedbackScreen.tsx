import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Screen, StatusBadge, useToast } from "@/components";
import { STATE_LABELS, type Room } from "@/booking/types";
import { DEMO_USER_ID } from "@/lib/state-api";
import { useBookingStore } from "@/stores/use-booking-store";
import {
  getFeedbackList,
  submitFeedback,
  sendRoomFeedback,
  type FeedbackReceipt,
} from "./feedbackApi";
import { partnerIds } from "./feedbackMock";
import { fromRoom } from "./roomAdapter";
import type { FeedbackPayload, FeedbackRecord } from "./feedbackTypes";
import { FeedbackForm } from "./FeedbackForm";
import { useDemoQuery, useWriteScenario } from "../mock/useDemo";
import { DemoPanel } from "../mock/DemoPanel";
import { Chip, useStyles } from "../components/UI";
import { EmptyState } from "../components/states/EmptyState";
import { LoadingState } from "../components/states/LoadingState";
import { ErrorState } from "../components/states/ErrorState";
import { ReportActions } from "../report/ReportActions";

interface Props {
  onWeekly?: () => void;
  roomId?: string;
  demo?: boolean;
}

/** C 的 toISOString() 是 UTC 时间，按设备时区显示，提交仍保留原始时间。 */
function localTime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 联调模式直接订阅 C 的当前房间，演示入口单独加载本地样本。 */
export function FeedbackScreen({ roomId, onWeekly, demo = false }: Props) {
  const room = useBookingStore((state) => state.room);
  const [, refresh] = useState(0);
  let rows: FeedbackRecord[];
  try {
    rows = demo ? [] : fromRoom(room, roomId);
  } catch {
    return (
      <Screen title="履约反馈">
        <ErrorState
          title="约练记录不完整"
          message="请返回约练房间核对信息后重试。"
          onRetry={() => refresh((n) => n + 1)}
        />
      </Screen>
    );
  }
  return (
    <Screen title="履约反馈" subtitle="分享这次约练的感受，私人反馈不会自动公开。">
      {demo ? (
        <DemoRecords roomId={roomId} onWeekly={onWeekly} />
      ) : rows[0] && room ? (
        <RecordDetail
          key={room.id}
          row={rows[0]}
          buddies={room.buddies}
          onWeekly={onWeekly}
        />
      ) : (
        <EmptyState
          title="暂无可反馈的约练"
          description="请先完成约练，或返回当前约练房间查看进度。"
        />
      )}
    </Screen>
  );
}

function DemoRecords({ roomId, onWeekly }: Props) {
  const s = useStyles();
  const query = useDemoQuery("feedback", getFeedbackList);
  const [selected, setSelected] = useState(roomId);
  const rows = query.data ?? [];
  const row = selected
    ? rows.find((r) => r.id === selected || r.roomId === selected)
    : rows[0];
  const [busy, setBusy] = useState(false);
  return (
    <>
      {query.isPending ? (
        <LoadingState label="正在读取约练记录…" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={query.retry} />
      ) : !row ? (
        <EmptyState
          title="暂时没有约练记录"
          description="完成一次约练后，就可以在这里留下反馈。"
        />
      ) : (
        <>
          <View style={s.row}>
            {rows.map((item) => (
              <Chip
                key={item.id}
                selected={item.id === row.id}
                disabled={busy}
                label={
                  item.activityType +
                  " · " +
                  (item.status === "completed"
                    ? item.submittedAt
                      ? "已提交"
                      : "待反馈"
                    : STATE_LABELS[item.status])
                }
                onPress={() => setSelected(item.id)}
              />
            ))}
          </View>
          <RecordDetail
            key={row.id}
            row={row}
            buddies={[]}
            demo
            onWeekly={onWeekly}
            setBusy={setBusy}
          />
        </>
      )}
      {!busy && <DemoPanel />}
    </>
  );
}

/** 回执按用户、模式和房间隔离；409 只展示已提交，不把本次输入当作历史评价。 */
function RecordDetail({
  row,
  buddies,
  demo = false,
  onWeekly,
  setBusy,
}: Props & {
  row: FeedbackRecord;
  buddies: Room["buddies"];
  setBusy?: (value: boolean) => void;
}) {
  const client = useQueryClient();
  const s = useStyles();
  const { showToast } = useToast();
  const mode = useWriteScenario();
  const lock = useRef(false);
  const key = ["d", "receipt", DEMO_USER_ID, demo, row.roomId] as const;
  const receipt = useQuery<FeedbackReceipt>({
    queryKey: key,
    queryFn: skipToken,
    gcTime: Infinity,
  });
  const mutation = useMutation({
    mutationFn: async ({
      payload,
      retry,
    }: {
      payload: FeedbackPayload;
      retry: boolean;
    }): Promise<FeedbackReceipt> => {
      if (!demo) return sendRoomFeedback(row, payload);
      return {
        record: await submitFeedback(payload, { scenario: retry ? "success" : mode }),
      };
    },
    onSuccess: (result) => {
      client.setQueryData(key, result);
      if (demo) {
        client.setQueriesData<FeedbackRecord[]>({ queryKey: ["d", "feedback"] }, (rows) =>
          rows?.map((r) => (r.id === row.id ? result.record : r)),
        );
      } else {
        void client.invalidateQueries({ queryKey: ["d", "weekly", DEMO_USER_ID] });
        void client.invalidateQueries({ queryKey: ["state", "today", DEMO_USER_ID] });
      }
      showToast({
        message: result.duplicate ? "这场约练已经反馈过了" : "感谢你的反馈",
        tone: result.duplicate ? "info" : "success",
      });
    },
    onSettled: () => {
      lock.current = false;
      setBusy?.(false);
    },
  });
  const saved = receipt.data?.record ?? row;
  const members = demo
    ? [{ id: partnerIds[row.roomId], name: row.partnerName }]
    : buddies;
  return (
    <>
      <Card style={s.card}>
        <View style={s.spread}>
          <Text style={s.head}>{row.activityType}</Text>
          <StatusBadge
            label={STATE_LABELS[row.status]}
            tone={row.status === "completed" ? "success" : "warning"}
          />
        </View>
        {row.completedAt ? (
          <Text style={s.muted}>完成时间 · {localTime(row.completedAt)}</Text>
        ) : (
          <Text style={s.muted}>约定时间 · {row.scheduledFor}</Text>
        )}
        {members.map((person) => (
          <View key={person.id ?? person.name}>
            <Text style={s.body}>搭子 · {person.name}</Text>
            {person.id && <ReportActions targetUserId={person.id} demo={demo} />}
          </View>
        ))}
      </Card>
      {row.status !== "completed" ? (
        <Card style={s.card}>
          <Text style={s.body}>这次约练{STATE_LABELS[row.status]}，无需填写评分。</Text>
        </Card>
      ) : receipt.data?.duplicate || saved.submittedAt ? (
        <Card style={s.card}>
          <Text accessibilityRole="alert" style={s.head}>
            {mutation.isSuccess && !receipt.data?.duplicate
              ? "反馈提交成功，感谢你的分享！"
              : "已提交反馈"}
          </Text>
          {receipt.data?.duplicate ? (
            <Text style={s.muted}>这场约练已提交过，暂时无法回看原评价。</Text>
          ) : (
            <>
              {saved.buddyId && members.length > 1 && (
                <Text style={s.body}>
                  评价对象 · {members.find((m) => m.id === saved.buddyId)?.name}
                </Text>
              )}
              <Text style={s.body}>评分 · {saved.rating} 星</Text>
              {!!saved.tags.length && (
                <Text style={s.body}>{saved.tags.join(" · ")}</Text>
              )}
              {!!saved.comment && <Text style={s.body}>{saved.comment}</Text>}
              {receipt.data?.message && (
                <Text style={s.body}>已为你微调 · {receipt.data.message}</Text>
              )}
            </>
          )}
          {onWeekly && <Button fullWidth label="查看周报" onPress={onWeekly} />}
        </Card>
      ) : (
        <FeedbackForm
          id={row.id}
          buddies={buddies}
          loading={mutation.isPending}
          error={mutation.error?.message}
          onSubmit={(payload) => {
            if (lock.current) return;
            lock.current = true;
            setBusy?.(true);
            mutation.mutate({ payload, retry: mutation.isError });
          }}
        />
      )}
    </>
  );
}
