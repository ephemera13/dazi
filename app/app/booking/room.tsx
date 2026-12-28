import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { Actions, InfoRow, SectionTitle } from "@/booking/booking-ui";
import {
  ACTIVITY_LABELS,
  INTENSITY_LABELS,
  STATE_LABELS,
  type Room,
  type RoomState,
} from "@/booking/types";
import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ExplanationCard } from "@/components/ExplanationCard";
import { Screen } from "@/components/Screen";
import { StateCard } from "@/components/StateCard";
import { StatusBadge, type BadgeTone } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useBookingStore } from "@/stores/use-booking-store";
import { spacing, typography, useAppTheme } from "@/theme";

/** 履约进度的四步 */
const STEPS: readonly { label: string; done: (state: RoomState) => boolean }[] = [
  { label: "约定成功", done: () => true },
  // 取消和未履约都没有签过到，这一步不能显示为已完成
  { label: "到场签到", done: (state) => state === "checked_in" || state === "completed" },
  { label: "运动中", done: (state) => state === "checked_in" || state === "completed" },
  { label: "已完成", done: (state) => state === "completed" },
];

const STATE_TONES: Record<RoomState, BadgeTone> = {
  matching: "privacy",
  matched: "privacy",
  checked_in: "success",
  completed: "success",
  cancelled: "warning",
  no_show: "warning",
};

/** 取消原因：都不扣分、不清零 */
const CANCEL_REASONS = [
  "今天有点累，想休息",
  "临时有事走不开",
  "天气不合适",
  "想换个时间再约",
];

export default function RoomScreen() {
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const room = useBookingStore((state) => state.room);
  const dispatch = useBookingStore((state) => state.dispatch);
  const reset = useBookingStore((state) => state.reset);

  const [sheetVisible, setSheetVisible] = useState(false);

  const run = (event: Parameters<typeof dispatch>[0]) => {
    if (!dispatch(event)) {
      showToast({ message: "现在还不能这样做", tone: "warning" });
    }
  };

  const startOver = () => {
    reset();
    router.replace("/booking");
  };

  if (!room) {
    return (
      <Screen subtitle="确认约练信息后，你和搭子会在这里签到。" title="约练房间">
        <StateCard
          actionLabel="去发起约练"
          description="还没有进行中的约练。"
          kind="empty"
          onAction={() => router.replace("/booking")}
          title="还没有约练房间"
        />
      </Screen>
    );
  }

  const { invite, state } = room;
  return (
    <Screen
      bottomAction={
        <RoomActions
          onCancel={() => setSheetVisible(true)}
          onCheckIn={() => run({ type: "check_in" })}
          onComplete={() => run({ type: "complete" })}
          onStartOver={startOver}
          onTimeout={() => run({ type: "timeout" })}
          state={state}
        />
      }
      subtitle="到了约定时间点签到，练完点完成。"
      title="约练房间"
      variant="action"
    >
      <Card emphasis="state">
        <StatusBadge label={STATE_LABELS[state]} tone={STATE_TONES[state]} />

        <Text style={[typography.title, styles.title, { color: colors.text }]}>
          {ACTIVITY_LABELS[invite.activityCode]} · {invite.durationMinutes} 分钟
        </Text>

        <View style={styles.info}>
          <InfoRow label="时间">
            <Text style={[typography.body, { color: colors.text }]}>
              {invite.timeText}
            </Text>
          </InfoRow>
          <InfoRow label="地点">
            <Text style={[typography.body, { color: colors.text }]}>
              {invite.place}
            </Text>
          </InfoRow>
          <InfoRow label="强度">
            <Text style={[typography.body, { color: colors.text }]}>
              {INTENSITY_LABELS[invite.intensity]}
            </Text>
          </InfoRow>
        </View>
      </Card>

      <Card>
        <SectionTitle>履约进度</SectionTitle>
        <View style={styles.steps}>
          {STEPS.map((step) => (
            <StatusBadge
              key={step.label}
              label={step.label}
              size="large"
              tone={step.done(state) ? "success" : "neutral"}
            />
          ))}
        </View>
        <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
          没有完成也不扣分、不清零，下次再轻一点就好。
        </Text>
      </Card>

      <Card>
        <SectionTitle>一起约练的人</SectionTitle>
        {room.buddies.map((buddy) => (
          <View key={buddy.id} style={styles.member}>
            <Text style={[typography.body, { color: colors.text }]}>{buddy.name}</Text>
            <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
              {buddy.dept}
            </Text>
          </View>
        ))}
      </Card>

      {state === "completed" ? (
        <ExplanationCard
          reasons={[
            {
              conclusion: "这次约练已完成",
              detail: "记录已经保存，履约反馈页由队友负责，接入后会在这里出现入口。",
            },
            {
              conclusion: "不用加量",
              detail: "保持现在的节奏，下次继续。",
            },
          ]}
          title="练完啦"
        />
      ) : null}

      {state === "cancelled" ? (
        <StateCard
          description="这次约练已取消，不扣分、不清零。想动的时候再来约。"
          kind="empty"
          title="已取消"
        />
      ) : null}

      {state === "no_show" ? (
        <StateCard
          description="到了约定时间还没有人签到，这次记为未履约。不扣分、不清零，下次约早一点或近一点就好。"
          kind="empty"
          title="这次没有完成履约"
        />
      ) : null}

      <BottomSheet
        dismissPolicy="destructive"
        visible={sheetVisible}
        footer={
          <Button
            fullWidth
            label="先不取消"
            onPress={() => setSheetVisible(false)}
            variant="secondary"
          />
        }
        onClose={() => setSheetVisible(false)}
        title="取消这次约练吗"
      >
        <Text style={[typography.body, { color: colors.textMuted }]}>
          取消不扣分、不清零。选一个原因，方便下次安排得更轻松。
        </Text>
        <View style={styles.reasons}>
          {CANCEL_REASONS.map((reason) => (
            <Button
              fullWidth
              key={reason}
              label={reason}
              onPress={() => {
                setSheetVisible(false);
                run({ type: "cancel" });
              }}
              variant="secondary"
            />
          ))}
        </View>
      </BottomSheet>
    </Screen>
  );
}

/** 按房间状态显示可以做的操作 */
function RoomActions({
  state,
  onCheckIn,
  onComplete,
  onCancel,
  onTimeout,
  onStartOver,
}: {
  state: Room["state"];
  onCheckIn: () => void;
  onComplete: () => void;
  onCancel: () => void;
  onTimeout: () => void;
  onStartOver: () => void;
}) {
  if (state === "matched") {
    return (
      <Actions>
        <Button fullWidth label="签到" onPress={onCheckIn} />
        <Button fullWidth label="取消约练" onPress={onCancel} variant="secondary" />
        {/* 演示入口：正式环境由系统在约定时间后触发 timeout */}
        <Button fullWidth label="模拟到点未签到（演示）" onPress={onTimeout} variant="text" />
      </Actions>
    );
  }

  if (state === "checked_in") {
    return (
      <Button fullWidth label="完成运动" onPress={onComplete} />
    );
  }

  if (state === "completed" || state === "cancelled" || state === "no_show") {
    return <Button fullWidth label="再约一次" onPress={onStartOver} />;
  }

  return <Button disabled fullWidth label="正在匹配搭子" />;
}

const styles = StyleSheet.create({
  title: {
    marginTop: spacing.md,
  },
  info: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  steps: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
    marginTop: spacing.md,
  },
  member: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  reasons: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
