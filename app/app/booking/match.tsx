import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { Actions, InfoRow, SectionTitle } from "@/booking/booking-ui";
import {
  ACTIVITY_LABELS,
  INTENSITY_LABELS,
  type Buddy,
} from "@/booking/types";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { ExplanationList } from "@/components/ExplanationCard";
import { Screen } from "@/components/Screen";
import { StateCard } from "@/components/StateCard";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useBookingStore } from "@/stores/use-booking-store";
import { spacing, typography, useAppTheme } from "@/theme";

export default function MatchingScreen() {
  const { colors } = useAppTheme();
  const { showToast } = useToast();

  const room = useBookingStore((state) => state.room);
  const searching = useBookingStore((state) => state.searching);
  const searched = useBookingStore((state) => state.searched);
  const candidates = useBookingStore((state) => state.candidates);
  const selectedIds = useBookingStore((state) => state.selectedIds);

  const toggleCandidate = useBookingStore((state) => state.toggleCandidate);
  const enterRoom = useBookingStore((state) => state.enterRoom);

  // 进入页面后找一次搭子；重复进入时如果已经找过就不再重找
  useEffect(() => {
    const state = useBookingStore.getState();
    if (state.room?.state === "matching" && !state.searched && !state.searching) {
      void state.search();
    }
  }, []);

  const invite = room?.invite;

  const handleEnter = () => {
    if (enterRoom()) {
      router.replace("/booking/room");
      return;
    }
    showToast({ message: "先选一位搭子", tone: "warning" });
  };

  return (
    <Screen
      bottomAction={
        candidates.length > 0 ? (
          <Button
            disabled={selectedIds.length === 0}
            fullWidth
            label={`邀请 ${Math.max(selectedIds.length, 1)} 位搭子并进入房间`}
            onPress={handleEnter}
          />
        ) : null
      }
      subtitle="按今天的状态帮你排好了顺序，最多可以邀请两位。"
      title="为你找到的搭子"
      variant="action"
    >
      {!room || !invite ? (
        <StateCard
          actionLabel="去发起约练"
          description="先说说想怎么动一动，再来找搭子。"
          kind="empty"
          onAction={() => router.replace("/booking")}
          title="还没有约练计划"
        />
      ) : (
        <>
          <Card>
            <SectionTitle>这次约练</SectionTitle>
            <InfoRow label="项目">
              <Text style={[typography.body, { color: colors.text }]}>
                {ACTIVITY_LABELS[invite.activityCode]}
              </Text>
            </InfoRow>
            <InfoRow label="时间">
              <Text style={[typography.body, { color: colors.text }]}>
                {invite.timeText} · {invite.durationMinutes} 分钟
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
          </Card>

          {searching ? (
            <StateCard
              description="正在按项目、强度和时间挑出合适的搭子。"
              kind="loading"
              title="正在找搭子"
            />
          ) : null}

          {!searching && searched && candidates.length === 0 ? (
            <StateCard
              actionLabel="回去修改约练信息"
              description="暂时没有合适的搭子，换一个项目或时间再试试。"
              kind="empty"
              onAction={() => router.back()}
              title="这次没有找到搭子"
            />
          ) : null}

          {!searching ? (
            candidates.map((buddy) => (
              <CandidateCard
                buddy={buddy}
                key={buddy.id}
                onToggle={() => toggleCandidate(buddy.id)}
                selected={selectedIds.includes(buddy.id)}
              />
            ))
          ) : null}
        </>
      )}
    </Screen>
  );
}

function CandidateCard({
  buddy,
  onToggle,
  selected,
}: {
  buddy: Buddy;
  onToggle: () => void;
  selected: boolean;
}) {
  const { colors } = useAppTheme();

  return (
    <Card
      accessibilityLabel={`${buddy.name}，匹配度 ${buddy.matchRate}%`}
      accessibilityRole="button"
      onPress={onToggle}
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[typography.section, { color: colors.text }]}>
            {buddy.name}
          </Text>
          <Text style={[typography.bodySmall, { color: colors.textMuted }]}>
            {buddy.dept}
          </Text>
        </View>
        <StatusBadge label={`匹配度 ${buddy.matchRate}%`} tone="moderate" />
      </View>

      <Text style={[typography.section, styles.reasonTitle, { color: colors.text }]}>
        为什么推荐这位搭子
      </Text>
      <ExplanationList reasons={buddy.reasons} />

      <Actions>
        <Button
          label={selected ? "已选择，点此取消" : "选择这位搭子"}
          onPress={onToggle}
          variant={selected ? "primary" : "secondary"}
        />
      </Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
  reasonTitle: {
    marginTop: spacing.lg,
  },
});
