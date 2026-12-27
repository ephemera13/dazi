import { StyleSheet, Text, View } from "react-native";
import { CheckCircle2 } from "lucide-react-native";

import { Card } from "@/components/Card";
import {
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

export type ExplanationItem = {
  conclusion: string;
  detail: string;
};

type ExplanationListProps = {
  reasons: readonly ExplanationItem[];
};

export function ExplanationList({ reasons }: ExplanationListProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.list}>
      {reasons.map((reason, index) => (
        <View
          key={`${reason.conclusion}-${index}`}
          style={styles.reasonRow}
        >
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: colors.brandSoft },
            ]}
          >
            <CheckCircle2
              color={colors.brandStrong}
              size={16}
              strokeWidth={2.2}
            />
          </View>
          <View style={styles.reasonCopy}>
            <Text style={[typography.section, { color: colors.text }]}>
              {reason.conclusion}
            </Text>
            <Text
              style={[
                typography.bodySmall,
                { color: colors.textMuted },
              ]}
            >
              {reason.detail}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

type ExplanationCardProps = {
  title: string;
  reasons: readonly ExplanationItem[];
};

export function ExplanationCard({
  title,
  reasons,
}: ExplanationCardProps) {
  const { colors } = useAppTheme();

  return (
    <Card>
      <Text style={[typography.section, { color: colors.text }]}>
        {title}
      </Text>
      <ExplanationList reasons={reasons} />
    </Card>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  reasonRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: radii.icon,
    alignItems: "center",
    justifyContent: "center",
  },
  reasonCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
});
