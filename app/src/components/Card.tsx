import { StyleSheet, View, type ViewProps } from "react-native";
import { type PropsWithChildren } from "react";

import { SinkPressable } from "@/components/SinkPressable";
import { radii, spacing, useAppTheme } from "@/theme";

type CardProps = PropsWithChildren<
  ViewProps & {
    onPress?: () => void;
    emphasis?: "default" | "state";
  }
>;

export function Card({
  children,
  onPress,
  emphasis = "default",
  style,
  accessibilityLabel,
  ...viewProps
}: CardProps) {
  const { colors, shadows } = useAppTheme();
  const surfaceStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
    },
  ];

  if (onPress) {
    return (
      <SinkPressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={onPress}
        shadowStyle={emphasis === "state" ? shadows.stateCard : shadows.card}
        style={[surfaceStyle, style]}
        contentStyle={styles.content}
      >
        {children}
      </SinkPressable>
    );
  }

  return (
    <View
      {...viewProps}
      accessibilityLabel={accessibilityLabel}
      style={[
        surfaceStyle,
        emphasis === "state" ? shadows.stateCard : shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.card,
  },
  content: {
    padding: spacing.card,
  },
});
