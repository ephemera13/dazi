import { StyleSheet, Text, View } from "react-native";
import { Footprints } from "lucide-react-native";

import { Card } from "@/components/Card";
import {
  ExplanationList,
  type ExplanationItem,
} from "@/components/ExplanationCard";
import { SinkPressable } from "@/components/SinkPressable";
import {
  StatusBadge,
  type BadgeTone,
} from "@/components/StatusBadge";
import {
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

export type StatusConclusion = "恢复一下" | "稳一稳" | "往前一步";

export type MicroAction = {
  title: string;
  detail: string;
  durationLabel?: string;
  onPress?: () => void;
};

type StatusCardProps = {
  conclusion: StatusConclusion;
  updatedLabel?: string;
  reasons: readonly ExplanationItem[];
  microAction?: MicroAction;
};

const conclusionPresentation: Record<
  StatusConclusion,
  { tone: BadgeTone; intensity: string }
> = {
  恢复一下: {
    tone: "recovery",
    intensity: "轻负荷",
  },
  稳一稳: {
    tone: "moderate",
    intensity: "适中",
  },
  往前一步: {
    tone: "high",
    intensity: "偏高",
  },
};

export function StatusCard({
  conclusion,
  updatedLabel,
  reasons,
  microAction,
}: StatusCardProps) {
  const { colors } = useAppTheme();
  const presentation = conclusionPresentation[conclusion];
  const microActionContent = microAction ? (
    <>
      <View
        style={[
          styles.actionIcon,
          { backgroundColor: colors.lime },
        ]}
      >
        <Footprints
          color={colors.limeInk}
          size={24}
          strokeWidth={2.2}
        />
      </View>
      <View style={styles.actionCopy}>
        <View style={styles.actionTitleRow}>
          <Text style={[typography.section, { color: colors.text }]}>
            {microAction.title}
          </Text>
          {microAction.durationLabel ? (
            <Text
              style={[
                typography.caption,
                { color: colors.brandStrong },
              ]}
            >
              {microAction.durationLabel}
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            typography.bodySmall,
            { color: colors.textMuted },
          ]}
        >
          {microAction.detail}
        </Text>
      </View>
    </>
  ) : null;

  return (
    <Card emphasis="state">
      <View style={styles.topRow}>
        <Text style={[typography.section, { color: colors.textMuted }]}>
          今天的状态
        </Text>
        {updatedLabel ? (
          <Text style={[typography.caption, { color: colors.textMuted2 }]}>
            {updatedLabel}
          </Text>
        ) : null}
      </View>

      <Text
        accessibilityRole="header"
        style={[typography.display, styles.conclusion, { color: colors.text }]}
      >
        {conclusion}
      </Text>
      <StatusBadge
        label={presentation.intensity}
        size="large"
        tone={presentation.tone}
      />

      <View style={styles.explanationBlock}>
        <Text style={[typography.section, { color: colors.text }]}>
          为什么这样建议
        </Text>
        <ExplanationList reasons={reasons} />
      </View>

      {microAction?.onPress ? (
        <SinkPressable
          accessibilityLabel={microAction.title}
          accessibilityRole="button"
          onPress={microAction.onPress}
          style={[
            styles.microAction,
            { backgroundColor: colors.surfaceSoft },
          ]}
          contentStyle={styles.microActionContent}
        >
          {microActionContent}
        </SinkPressable>
      ) : microAction ? (
        <View
          style={[
            styles.microAction,
            styles.microActionContent,
            { backgroundColor: colors.surfaceSoft },
          ]}
        >
          {microActionContent}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  conclusion: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  explanationBlock: {
    marginTop: spacing.lg,
  },
  microAction: {
    marginTop: spacing.lg,
    borderRadius: radii.cardInner,
  },
  microActionContent: {
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: radii.icon,
    alignItems: "center",
    justifyContent: "center",
  },
  actionCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
  actionTitleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
});
