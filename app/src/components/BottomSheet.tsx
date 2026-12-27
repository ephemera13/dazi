import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  type PropsWithChildren,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { SinkPressable } from "@/components/SinkPressable";
import {
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

export type DismissPolicy =
  | "normal"
  | "destructive"
  | "unsaved"
  | "processing";

type CloseReason = "backdrop" | "button" | "handle" | "system";

type BottomSheetProps = PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  dismissPolicy?: DismissPolicy;
  confirmTitle?: string;
  confirmDescription?: string;
}>;

type CloseAction = "close" | "confirm" | "block";

function getCloseAction(
  policy: DismissPolicy,
  reason: CloseReason,
): CloseAction {
  if (policy === "normal") {
    return "close";
  }

  if (policy === "destructive") {
    if (reason === "button" || reason === "system") {
      return "close";
    }
    return "confirm";
  }

  if (policy === "unsaved") {
    return "confirm";
  }

  if (reason === "button" || reason === "system") {
    return "block";
  }

  return "confirm";
}

export function BottomSheet({
  visible,
  title,
  onClose,
  footer,
  children,
  dismissPolicy = "normal",
  confirmTitle = "确认关闭吗？",
  confirmDescription = "当前内容还没有处理完，关闭后可以稍后再试。",
}: BottomSheetProps) {
  const { colors, shadows } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [confirming, setConfirming] = useState(false);
  const [dragY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      dragY.setValue(0);
      Animated.spring(dragY, {
        toValue: 0,
        damping: 22,
        stiffness: 240,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
    }
  }, [dragY, visible]);

  const requestClose = useCallback(
    (reason: CloseReason) => {
      if (confirming) {
        if (!["backdrop", "handle"].includes(reason)) {
          setConfirming(false);
        }
        return;
      }

      const action = getCloseAction(dismissPolicy, reason);

      if (action === "close") {
        onClose();
      }

      if (action === "confirm") {
        setConfirming(true);
      }
    },
    [confirming, dismissPolicy, onClose],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_, gesture) => {
          const next = Math.max(0, gesture.dy);
          dragY.setValue(next);
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 80 || gesture.vy > 0.8) {
            requestClose("handle");
          } else {
            Animated.spring(dragY, {
              toValue: 0,
              damping: 22,
              stiffness: 240,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragY, {
            toValue: 0,
            damping: 22,
            stiffness: 240,
            useNativeDriver: true,
          }).start();
        },
      }),
    [dragY, requestClose],
  );

  return (
    <Modal
      animationType="fade"
      onRequestClose={() => requestClose("system")}
      onShow={() => setConfirming(false)}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityLabel="关闭底部弹层"
          onPress={() => requestClose("backdrop")}
          style={styles.backdrop}
        />
        <Animated.View
          style={[
            styles.sheet,
            shadows.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              maxHeight: height * 0.8,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              transform: [{ translateY: dragY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.headerArea}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.border },
              ]}
            />
            <View style={styles.header}>
              <Text
                accessibilityRole="header"
                style={[typography.title, { color: colors.text }]}
              >
                {title}
              </Text>
              <SinkPressable
                accessibilityLabel="关闭"
                accessibilityRole="button"
                disabled={dismissPolicy === "processing"}
                onPress={() => requestClose("button")}
                style={[
                  styles.closeButton,
                  { backgroundColor: colors.surfaceSoft },
                  dismissPolicy === "processing" && styles.closeDisabled,
                ]}
                contentStyle={styles.closeButtonContent}
              >
                <X
                  color={
                    dismissPolicy === "processing"
                      ? colors.disabledText
                      : colors.text
                  }
                  size={20}
                  strokeWidth={2.2}
                />
              </SinkPressable>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>

          {confirming ? (
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.confirmPanel,
                { backgroundColor: colors.surfaceSoft },
              ]}
            >
              <View style={styles.confirmCopy}>
                <Text style={[typography.section, { color: colors.text }]}>
                  {confirmTitle}
                </Text>
                <Text
                  style={[
                    typography.bodySmall,
                    { color: colors.textMuted },
                  ]}
                >
                  {confirmDescription}
                </Text>
              </View>
              <View style={styles.confirmActions}>
                <Button
                  label="继续保留"
                  onPress={() => setConfirming(false)}
                  variant="text"
                />
                <Button
                  label="确认关闭"
                  onPress={onClose}
                  variant="secondary"
                />
              </View>
            </View>
          ) : (
            footer
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(3, 20, 15, 0.42)",
  },
  sheet: {
    width: "100%",
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  headerArea: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radii.pill,
    alignSelf: "center",
    marginBottom: spacing.sm,
  },
  header: {
    paddingHorizontal: spacing.page,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
  },
  closeButtonContent: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  closeDisabled: {
    opacity: 0.55,
  },
  scrollContent: {
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.lg,
  },
  confirmPanel: {
    marginHorizontal: spacing.page,
    padding: spacing.md,
    borderRadius: radii.cardInner,
    gap: spacing.md,
  },
  confirmCopy: {
    gap: spacing.xxs,
  },
  confirmActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: spacing.xs,
  },
});
