import { StyleSheet, Text, View } from "react-native";

import { Card } from "@/components/Card";
import {
  ExplanationList,
  type ExplanationItem,
} from "@/components/ExplanationCard";
import { StatusBadge } from "@/components/StatusBadge";
import { spacing, typography, useAppTheme } from "@/theme";

type MatchingReasonCardProps = {
  partnerName: string;
  sharedActivity?: string;
  reasons: readonly ExplanationItem[];
};

export function MatchingReasonCard({
  partnerName,
  sharedActivity,
  reasons,
}: MatchingReasonCardProps) {
  const { colors } = useAppTheme();

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[typography.section, { color: colors.text }]}>
            {partnerName}
          </Text>
          {sharedActivity ? (
            <Text
              style={[
                typography.bodySmall,
                { color: colors.textMuted },
              ]}
            >
              {sharedActivity}
            </Text>
          ) : null}
        </View>
        <StatusBadge label="候选搭子" tone="privacy" />
      </View>
      <Text
        style={[
          typography.section,
          styles.title,
          { color: colors.text },
        ]}
      >
        为什么推荐这位搭子
      </Text>
      <ExplanationList reasons={reasons} />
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
  title: {
    marginTop: spacing.lg,
  },
});
