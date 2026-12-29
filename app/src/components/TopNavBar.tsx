import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  type LucideIcon,
} from "lucide-react-native";

import { SinkPressable } from "@/components/SinkPressable";
import { iconSizes, radii, spacing, useAppTheme } from "@/theme";

export type TopNavAction = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

type TopNavBarProps = {
  showBack?: boolean;
  onBack?: () => void;
  actions?: readonly TopNavAction[];
};

export function TopNavBar({
  showBack = true,
  onBack,
  actions = [],
}: TopNavBarProps) {
  const router = useRouter();
  const { colors, shadows } = useAppTheme();
  const visibleActions = actions.slice(0, 2);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <View
      accessibilityRole="toolbar"
      style={[
        styles.bar,
        shadows.card,
        {
          backgroundColor: colors.nav,
          borderColor: colors.border,
        },
      ]}
    >
      {showBack ? (
        <NavIconButton
          icon={ArrowLeft}
          label="返回"
          onPress={handleBack}
        />
      ) : (
        <View />
      )}
      <View style={styles.actions}>
        {visibleActions.map((action) => (
          <NavIconButton
            key={action.label}
            icon={action.icon}
            label={action.label}
            onPress={action.onPress}
            disabled={action.disabled}
          />
        ))}
      </View>
    </View>
  );
}

type NavIconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

function NavIconButton({
  icon: Icon,
  label,
  onPress,
  disabled = false,
}: NavIconButtonProps) {
  const { colors } = useAppTheme();

  return (
    <SinkPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.iconButton, disabled && styles.disabled]}
      contentStyle={styles.iconButtonContent}
    >
      <Icon
        color={disabled ? colors.disabledText : colors.text}
        size={iconSizes.list}
        strokeWidth={2.2}
      />
    </SinkPressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 48,
    paddingHorizontal: 4,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
  },
  iconButtonContent: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.55,
  },
});
