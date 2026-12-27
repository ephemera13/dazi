import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  TopNavBar,
  type TopNavAction,
} from "@/components/TopNavBar";
import {
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

type ScreenProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  variant?: "browse" | "action";
  showBack?: boolean;
  navActions?: readonly TopNavAction[];
  bottomAction?: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}>;

export function Screen({
  children,
  title,
  subtitle,
  variant = "browse",
  showBack = true,
  navActions = [],
  bottomAction,
  contentContainerStyle,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const bottomContentPadding =
    variant === "action" ? 172 + insets.bottom : insets.bottom + 34;

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: colors.background }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 72,
            paddingBottom: bottomContentPadding,
          },
          contentContainerStyle,
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[typography.display, { color: colors.text }]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              typography.body,
              styles.subtitle,
              { color: colors.textMuted },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
        <View style={styles.body}>{children}</View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={[
          styles.navOverlay,
          {
            top: insets.top + spacing.xs,
          },
        ]}
      >
        <TopNavBar showBack={showBack} actions={navActions} />
      </View>

      {variant === "action" && bottomAction ? (
        <View
          style={[
            styles.bottomAction,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 34),
            },
          ]}
        >
          {bottomAction}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.page,
  },
  subtitle: {
    marginTop: spacing.md,
  },
  body: {
    marginTop: spacing.lg,
    gap: spacing.section,
  },
  navOverlay: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    zIndex: 10,
  },
  bottomAction: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
