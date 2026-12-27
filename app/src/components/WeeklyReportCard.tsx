import { StyleSheet, Text, View, type ViewProps } from "react-native";
import { ArrowUpRight } from "lucide-react-native";

import { Card } from "@/components/Card";
import { spacing, typography, useAppTheme } from "@/theme";

export type WeeklyMetric = {
  label: string;
  value: string;
};

type WeeklyReportCardProps = {
  style?: ViewProps["style"];
  title?: string;
  summary: string;
  completed: readonly WeeklyMetric[];
  adjustment: string;
  unfinishedMessage?: string;
};

export function WeeklyReportCard({
  style,
  title = "本周周报",
  summary,
  completed,
  adjustment,
  unfinishedMessage = "没有完成的约练不会被惩罚，下周只做一点微调。",
}: WeeklyReportCardProps) {
  const { colors } = useAppTheme();

  return (
    <Card style={style}>
      <Text style={[typography.section, { color: colors.textMuted }]}>
        {title}
      </Text>
      <Text
        style={[
          typography.title,
          styles.summary,
          { color: colors.text },
        ]}
      >
        {summary}
      </Text>

      <View style={styles.metricGrid}>
        {completed.map((metric) => (
          <View
            key={metric.label}
            style={[
              styles.metric,
              { backgroundColor: colors.surfaceSoft },
            ]}
          >
            <Text style={[typography.title, { color: colors.text }]}>
              {metric.value}
            </Text>
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted },
              ]}
            >
              {metric.label}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.adjustmentRow}>
        <ArrowUpRight
          color={colors.brandStrong}
          size={20}
          strokeWidth={2.2}
        />
        <View style={styles.adjustmentCopy}>
          <Text style={[typography.section, { color: colors.text }]}>
            下次微调
          </Text>
          <Text
            style={[
              typography.bodySmall,
              { color: colors.textMuted },
            ]}
          >
            {adjustment}
          </Text>
        </View>
      </View>

      <Text
        style={[
          typography.caption,
          styles.unfinished,
          { color: colors.textMuted2 },
        ]}
      >
        {unfinishedMessage}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: {
    marginTop: spacing.xs,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  metric: {
    minWidth: 96,
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: 24,
    gap: spacing.xxs,
  },
  adjustmentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  adjustmentCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
  unfinished: {
    marginTop: spacing.md,
  },
});
