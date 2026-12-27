import { StyleSheet, Text } from "react-native";
import { SinkPressable } from "@/components/SinkPressable";
import { spacing, typography, radii, useAppTheme } from "@/theme";

/** 只补充 D 的表单布局，卡片、字号和颜色均来自 A。 */
export function useStyles() {
  const { colors } = useAppTheme();
  return StyleSheet.create({
    inset: { padding: spacing.card },
    card: { padding: spacing.card, gap: spacing.sm },
    row: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: spacing.xs,
    },
    spread: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: spacing.xs,
    },
    head: { ...typography.section, color: colors.text },
    body: { ...typography.body, color: colors.text },
    muted: { ...typography.bodySmall, color: colors.textMuted },
    field: {
      ...typography.body,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radii.input,
      backgroundColor: colors.surfaceSoft,
      padding: spacing.md,
      minHeight: 96,
      color: colors.text,
      textAlignVertical: "top",
    },
    good: { ...typography.body, color: colors.success },
    danger: { ...typography.body, color: colors.danger },
  });
}

/** 标签补充选中语义，沿用 A 的按压效果。 */
export function Chip({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <SinkPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={{
        borderWidth: 1,
        borderRadius: radii.pill,
        backgroundColor: selected ? colors.brand : colors.surfaceSoft,
        borderColor: selected ? colors.brand : colors.border,
        opacity: disabled ? 0.6 : 1,
      }}
      contentStyle={{
        minHeight: 40,
        paddingHorizontal: spacing.sm,
        justifyContent: "center",
      }}
    >
      <Text style={[typography.body, { color: selected ? colors.onBrand : colors.text }]}>
        {label}
      </Text>
    </SinkPressable>
  );
}
