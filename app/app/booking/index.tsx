import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import {
  DURATION_OPTIONS,
  EXAMPLES,
  PLACE_OPTIONS,
  TIME_OPTIONS,
  describeSlot,
} from "@/booking/local-parse";
import { Actions, EditableRow, InfoRow, SectionTitle } from "@/booking/booking-ui";
import { isActivityBlocked, suggestedActivities } from "@/booking/matching";
import {
  ACTIVITY_LABELS,
  ACTIVITY_OPTIONS,
  INTENSITY_LABELS,
  type ActivityCode,
} from "@/booking/types";
import {
  VOICE_MAX_SECONDS,
  createRecorder,
  createVoiceSession,
  ensureMicrophonePermission,
  transcribeRecording,
  voiceErrorMessage,
  type VoicePhase,
} from "@/booking/voice";
import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ExplanationCard } from "@/components/ExplanationCard";
import { InputBar } from "@/components/InputBar";
import { Screen } from "@/components/Screen";
import { StateCard } from "@/components/StateCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useBookingStore } from "@/stores/use-booking-store";
import { spacing, typography, useAppTheme } from "@/theme";

/** 可以在底部弹层里补填的字段 */
type SheetKind = "activity" | "time" | "place" | "duration";

const SHEET_TITLES: Record<SheetKind, string> = {
  activity: "选择运动项目",
  time: "选择时间",
  place: "选择地点",
  duration: "选择时长",
};

export default function BookingScreen() {
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const draft = useBookingStore((state) => state.draft);
  const outcome = useBookingStore((state) => state.outcome);
  const parsing = useBookingStore((state) => state.parsing);
  const error = useBookingStore((state) => state.error);

  const parse = useBookingStore((state) => state.parse);
  const fillDraft = useBookingStore((state) => state.fillDraft);
  const setActivity = useBookingStore((state) => state.setActivity);
  const isDraftReady = useBookingStore((state) => state.isDraftReady);
  const confirm = useBookingStore((state) => state.confirm);

  const [text, setText] = useState("");
  const [sheet, setSheet] = useState<SheetKind | null>(null);

  const [voicePhase, setVoicePhase] = useState<VoicePhase>("idle");
  const [voiceSeconds, setVoiceSeconds] = useState(0);

  // 每次进入页面都从新的一次约练开始
  useEffect(() => {
    useBookingStore.getState().reset();
  }, []);

  // 语音输入：录音 → 转文字 → 走和手动输入相同的解析流程
  const voiceSession = useMemo(
    () =>
      createVoiceSession({
        createRecorder,
        transcribe: transcribeRecording,
        hasPermission: ensureMicrophonePermission,
        onPhase: setVoicePhase,
        onElapsed: setVoiceSeconds,
      }),
    [],
  );

  // 离开页面时停止录音并删除录音文件
  useEffect(() => () => voiceSession.dispose(), [voiceSession]);

  const handleStartVoice = async () => {
    try {
      await voiceSession.start();
    } catch (error) {
      useBookingStore.setState({ error: voiceErrorMessage(error) });
    }
  };

  const handleStopVoice = async () => {
    try {
      const transcript = await voiceSession.stop();
      if (transcript) {
        setText(transcript);
        await parse(transcript);
      }
    } catch (error) {
      useBookingStore.setState({ error: voiceErrorMessage(error) });
    }
  };

  const handleCancelVoice = () => {
    voiceSession.cancel();
    setVoiceSeconds(0);
  };

  const listening = voicePhase !== "idle";

  const constraints = outcome?.constraints ?? null;
  const safetyTriggered = Boolean(
    constraints?.safetyTriggered || outcome?.safety?.triggered,
  );
  const activityBlocked = Boolean(
    draft?.activityCode && isActivityBlocked(draft.activityCode, constraints),
  );
  const suggestions =
    constraints && activityBlocked ? suggestedActivities(constraints) : [];
  const canConfirm = isDraftReady() && !activityBlocked && !safetyTriggered;

  const handleSubmit = () => {
    void parse(text);
  };

  const handleConfirm = () => {
    if (confirm()) {
      router.push("/booking/match");
      return;
    }
    showToast({ message: "还差一点信息，补上就能约", tone: "warning" });
  };

  const pickActivity = (code: string) => {
    const known = ACTIVITY_OPTIONS.find((item) => item.code === code);
    if (!known) return;
    setActivity(known.code);
    setSheet(null);
  };

  const showDraft = !parsing && draft !== null && outcome?.intent === "find_partner";

  return (
    <Screen
      bottomAction={
        showDraft ? (
          <Button
            disabled={!canConfirm}
            fullWidth
            label="确认并寻找搭子"
            onPress={handleConfirm}
          />
        ) : null
      }
      subtitle="说说想怎么动一动，确认信息后帮你找搭子。"
      title="发起约练"
      variant="action"
    >
      <InputBar
        onChangeText={(value) => {
          setText(value);
          useBookingStore.setState({ error: null });
        }}
        elapsedSeconds={voiceSeconds}
        error={error ?? undefined}
        mode={parsing ? "parsing" : listening ? "listening" : "text"}
        onCancelVoice={handleCancelVoice}
        onStartVoice={() => void handleStartVoice()}
        onSubmit={handleSubmit}
        placeholder="比如：今晚七点找搭子一起去操场散步30分钟，低强度"
        value={text}
      />

      {listening && !parsing ? (
        <View style={styles.voice}>
          {voicePhase === "recording" ? (
            <>
              <Button
                fullWidth
                label="说完了，转成文字"
                onPress={() => void handleStopVoice()}
              />
              <Text style={[typography.caption, { color: colors.textMuted2 }]}>
                最多录音 {VOICE_MAX_SECONDS} 秒，到时间会自动转成文字。录音只用于转写，
                转完立即删除，不会保存。
              </Text>
            </>
          ) : (
            <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
              正在把语音转成文字…
            </Text>
          )}
        </View>
      ) : null}

      {draft === null && !parsing && !listening ? (
        <View style={styles.examples}>
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
            不确定怎么说？点一句试试
          </Text>
          {EXAMPLES.map((example) => (
            <StatusBadge
              key={example}
              label={example}
              onPress={() => {
                setText(example);
                void parse(example);
              }}
            />
          ))}
        </View>
      ) : null}

      {parsing ? (
        <StateCard
          kind="loading"
          loadingDetail="解析比平时慢一些，仍会给你一个可以修改的结果。"
          title="正在理解你的约练想法"
          description="很快就好。"
        />
      ) : null}

      {!parsing && outcome && outcome.intent !== "find_partner" ? (
        <StateCard
          actionLabel={safetyTriggered ? "好的，先休息" : "重新说说"}
          description={
            outcome.safety?.triggered
              ? (outcome.safety.message ?? "先照顾好自己，暂时不安排运动。")
              : "换一种说法，比如「今晚七点找搭子一起去操场散步30分钟，低强度」。"
          }
          kind="empty"
          onAction={() => {
            setText("");
            useBookingStore.getState().reset();
          }}
          title={safetyTriggered ? "今天先不安排约练" : "这次没有听出约练计划"}
        />
      ) : null}

      {showDraft && draft ? (
        <>
          {safetyTriggered ? (
            <Card>
              <StatusBadge label="先照顾好自己" tone="danger" />
              <Text
                style={[
                  typography.title,
                  styles.blockedTitle,
                  { color: colors.text },
                ]}
              >
                今天先不安排约练
              </Text>
              <Text style={[typography.body, { color: colors.textMuted }]}>
                {outcome?.safety?.message ??
                  "今天的状态需要先休息，等状态好一些再约搭子。"}
              </Text>
            </Card>
          ) : null}

          {constraints ? (
            <ExplanationCard
              reasons={[
                {
                  conclusion: `强度不超过「${INTENSITY_LABELS[constraints.maxIntensity]}」`,
                  detail: "根据今天的状态，只推荐节奏合适的搭子。",
                },
                {
                  conclusion: `优先推荐${labelsOf(constraints.suitableActivities)}`,
                  detail: "今天做这些活动更合适。",
                },
                {
                  conclusion:
                    constraints.avoidActivities.length > 0
                      ? `避开${labelsOf(constraints.avoidActivities)}`
                      : "今天没有需要避开的项目",
                  detail: "这些项目今天先不推荐。",
                },
              ]}
              title="今天按什么条件找搭子"
            />
          ) : null}

          <Card>
            <SectionTitle>确认约练信息</SectionTitle>

            <EditableRow
              label="项目"
              onPress={() => setSheet("activity")}
              value={
                draft.activityCode ? ACTIVITY_LABELS[draft.activityCode] : "还没确定"
              }
            />
            <EditableRow
              label="时间"
              onPress={() => setSheet("time")}
              value={draft.timeText ?? "还没确定"}
            />
            <EditableRow
              label="地点"
              onPress={() => setSheet("place")}
              value={draft.place ?? "还没确定"}
            />
            <EditableRow
              label="时长"
              onPress={() => setSheet("duration")}
              value={`${draft.durationMinutes ?? 30} 分钟`}
            />
            <InfoRow label="强度">
              <Text style={[typography.body, { color: colors.text }]}>
                {draft.intensity ? INTENSITY_LABELS[draft.intensity] : "还没确定"}
              </Text>
            </InfoRow>

            {!isDraftReady() ? (
              <View style={styles.clarify}>
                {outcome.clarificationQuestion ? (
                  <Text style={[typography.body, { color: colors.text }]}>
                    {outcome.clarificationQuestion}
                  </Text>
                ) : null}
                <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
                  还差{outcome.missingSlots.map(describeSlot).join("、")}
                  ，点「修改」补上就能约。
                </Text>
              </View>
            ) : null}

            {activityBlocked ? (
              <View style={styles.blocked}>
                <Text style={[typography.body, { color: colors.text }]}>
                  今天更适合{labelsOf(suggestions)}，换一个项目就能继续。
                </Text>
                <Actions>
                  {suggestions.map((code) => (
                    <Button
                      key={code}
                      label={`改成${ACTIVITY_LABELS[code]}`}
                      onPress={() => pickActivity(code)}
                      variant="secondary"
                    />
                  ))}
                </Actions>
              </View>
            ) : null}
          </Card>

          <Text style={[typography.caption, { color: colors.textMuted2 }]}>
            地点由你填写，签到由你主动确认，不上传实时轨迹。
          </Text>
        </>
      ) : null}

      <BottomSheet
        footer={
          sheet ? (
            <Button
              fullWidth
              label="完成"
              onPress={() => setSheet(null)}
              variant="secondary"
            />
          ) : null
        }
        onClose={() => setSheet(null)}
        title={sheet ? SHEET_TITLES[sheet] : ""}
        visible={sheet !== null}
      >
        {sheet === "activity" ? (
          <Options
            onPick={pickActivity}
            options={ACTIVITY_OPTIONS.map((item) => ({
              key: item.code,
              label: item.label,
            }))}
          />
        ) : null}
        {sheet === "time" ? (
          <Options
            onPick={(value) => {
              fillDraft({ timeText: value });
              setSheet(null);
            }}
            options={TIME_OPTIONS.map((value) => ({ key: value, label: value }))}
          />
        ) : null}
        {sheet === "place" ? (
          <Options
            onPick={(value) => {
              fillDraft({ place: value });
              setSheet(null);
            }}
            options={PLACE_OPTIONS.map((value) => ({ key: value, label: value }))}
          />
        ) : null}
        {sheet === "duration" ? (
          <Options
            onPick={(value) => {
              fillDraft({ durationMinutes: Number(value) });
              setSheet(null);
            }}
            options={DURATION_OPTIONS.map((value) => ({
              key: String(value),
              label: `${value} 分钟`,
            }))}
          />
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

function labelsOf(codes: readonly ActivityCode[]) {
  return codes.map((code) => ACTIVITY_LABELS[code]).join("、") || "轻松的活动";
}

function Options<T extends string>({
  onPick,
  options,
}: {
  onPick: (value: T) => void;
  options: readonly { key: T; label: string }[];
}) {
  return (
    <View style={styles.options}>
      {options.map((option) => (
        <Button
          fullWidth
          key={option.key}
          label={option.label}
          onPress={() => onPick(option.key)}
          variant="secondary"
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  examples: {
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  voice: {
    gap: spacing.xs,
  },
  clarify: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  blocked: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  blockedTitle: {
    marginTop: spacing.md,
  },
  options: {
    gap: spacing.sm,
  },
});
