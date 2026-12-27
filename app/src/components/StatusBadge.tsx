import { StyleSheet, Text, View } from "react-native";
import { type LucideIcon } from "lucide-react-native";

import { SinkPressable } from "@/components/SinkPressable";
import { radii, spacing, typography, useAppTheme } from "@/theme";

export type BadgeTone =
  | "recovery"
  | "moderate"
  | "high"
  | "success"
  | "privacy"
  | "warning"
  | "danger"
  | "neutral";

type StatusBadgeProps = {
  label: string;
  tone?: BadgeTone;
  size?: "small" | "large";
  icon?: LucideIcon;
  onPress?: () => void;
};

export function StatusBadge({
  label,
  tone = "neutral",
  size = "small",
  icon: Icon,
  onPress,
}: StatusBadgeProps) {
  const { colors } = useAppTheme();
  const dotColor = tone === "neutral" ? colors.textMuted : colors[tone];
  const dotSize = size === "large" ? 7 : 6;

  const content = (
    <>
      {Icon ? (
        <Icon color={colors.textMuted} size={16} strokeWidth={2} />
      ) : (
        <View
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              backgroundColor: dotColor,
            },
          ]}
        />
      )}
      <Text style={[typography.label, { color: colors.text }]}>{label}</Text>
    </>
  );

  const containerStyle = [
    styles.container,
    {
      minHeight: size === "large" ? 28 : 24,
      paddingHorizontal: size === "large" ? 10 : 8,
      backgroundColor: colors.surfaceSoft,
    },
  ];

  if (onPress) {
    return (
      <SinkPressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        style={containerStyle}
        contentStyle={styles.content}
      >
        {content}
      </SinkPressable>
    );
  }

  return (
    <View style={containerStyle}>
      <View style={styles.content}>{content}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    alignSelf: "flex-start",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
  },
  dot: {
    borderRadius: radii.pill,
  },
});
