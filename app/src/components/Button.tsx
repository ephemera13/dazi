import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from "react-native";
import {
  ArrowRight,
  type LucideIcon,
} from "lucide-react-native";

import { SinkPressable } from "@/components/SinkPressable";
import {
  iconSizes,
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

type ButtonVariant = "primary" | "secondary" | "text";

type ButtonProps = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
};

const variantHeight: Record<ButtonVariant, number> = {
  primary: 52,
  secondary: 44,
  text: 40,
};

export function Button({
  label,
  variant = "primary",
  icon: Icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  ...pressableProps
}: ButtonProps) {
  const { colors, shadows } = useAppTheme();
  const isInactive = disabled || loading;

  const background =
    variant === "primary"
      ? colors.brand
      : variant === "secondary"
        ? colors.brandSoft
        : "transparent";
  const foreground =
    variant === "primary"
      ? colors.onBrand
      : variant === "secondary"
        ? colors.brandStrong
        : colors.brandStrong;

  const backgroundColor = disabled
    ? colors.disabledBackground
    : background;
  const textColor = disabled ? colors.disabledText : foreground;
  const DirectionIcon = variant === "text" ? ArrowRight : Icon;

  return (
    <SinkPressable
      {...pressableProps}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{
        disabled: isInactive,
        busy: loading,
      }}
      disabled={isInactive}
      shadowStyle={
        !isInactive && variant !== "text" ? shadows.button : undefined
      }
      style={[
        styles.base,
        !disabled && { backgroundColor },
        variant === "primary"
          ? styles.primaryRadius
          : styles.secondaryRadius,
        fullWidth ? styles.fullWidth : styles.autoWidth,
      ]}
      contentStyle={[
        styles.content,
        { minHeight: variantHeight[variant] },
        variant === "text" ? styles.textPadding : styles.buttonPadding,
      ]}
    >
      {DirectionIcon ? (
        <View style={styles.iconSlot}>
          {loading ? (
            <ActivityIndicator
              color={textColor}
              size={iconSizes.small}
            />
          ) : (
            <DirectionIcon
              color={textColor}
              size={iconSizes.list}
              strokeWidth={2.2}
            />
          )}
        </View>
      ) : null}
      {loading && !DirectionIcon ? (
        <ActivityIndicator
          color={textColor}
          size={iconSizes.small}
          style={[
            styles.loadingSpinner,
            { left: fullWidth ? spacing.lg : spacing.xs },
          ]}
        />
      ) : null}
      <Text style={[typography.button, styles.label, { color: textColor }]}>
        {label}
      </Text>
    </SinkPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
  },
  primaryRadius: {
    borderRadius: radii.pill,
  },
  secondaryRadius: {
    borderRadius: radii.pill,
  },
  fullWidth: {
    width: "100%",
  },
  autoWidth: {
    alignSelf: "flex-start",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  buttonPadding: {
    paddingHorizontal: spacing.lg,
  },
  iconSlot: {
    width: iconSizes.list,
    height: iconSizes.list,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingSpinner: {
    position: "absolute",
  },
  textPadding: {
    paddingHorizontal: spacing.xs,
  },
  label: {
    textAlign: "center",
  },
});
