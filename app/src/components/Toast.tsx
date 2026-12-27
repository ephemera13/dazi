import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  motion,
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

type ToastTone = "success" | "info" | "warning" | "error" | "loading";

type ToastOptions = {
  message: string;
  tone?: ToastTone;
  durationMs?: number;
  loading?: boolean;
  action?: {
    label: string;
    onPress: () => void;
  };
};

type ToastContextValue = {
  showToast: (options: ToastOptions) => void;
  dismissToast: () => void;
};

type ToastRecord = ToastOptions & {
  id: number;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const toneIcon: Record<ToastTone, LucideIcon> = {
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
  error: AlertCircle,
  loading: Info,
};

export function ToastProvider({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const { colors, shadows } = useAppTheme();
  const [toast, setToast] = useState<ToastRecord | null>(null);
  const [translateY] = useState(() => new Animated.Value(-20));
  const [opacity] = useState(() => new Animated.Value(0));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: motion.pressOutMs,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -16,
        duration: motion.pressOutMs,
        useNativeDriver: true,
      }),
    ]).start(() => setToast(null));
  }, [clearTimer, opacity, translateY]);

  const showToast = useCallback(
    (options: ToastOptions) => {
      clearTimer();
      idRef.current += 1;
      const nextToast: ToastRecord = {
        ...options,
        id: idRef.current,
      };
      setToast(nextToast);
      opacity.setValue(0);
      translateY.setValue(-20);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: motion.pressInMs,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: motion.pressOutMs,
          useNativeDriver: true,
        }),
      ]).start();

      if (!options.loading) {
        const duration =
          options.durationMs ??
          (options.action
            ? motion.toastReadableMs
            : motion.toastShortMs);

        timerRef.current = setTimeout(
          dismissToast,
          Math.min(duration, motion.toastMaxReadableMs),
        );
      }
    },
    [
      clearTimer,
      dismissToast,
      opacity,
      translateY,
    ],
  );

  useEffect(() => clearTimer, [clearTimer]);

  const contextValue = useMemo(
    () => ({
      showToast,
      dismissToast,
    }),
    [dismissToast, showToast],
  );

  const Icon = toast ? toneIcon[toast.tone ?? "info"] : Info;

  return (
    <ToastContext.Provider value={contextValue}>
      <View style={styles.root}>
        {children}
        {toast ? (
          <View
            pointerEvents="box-none"
            style={[styles.viewport, { top: insets.top + spacing.xs }]}
          >
            <Animated.View
              accessibilityLiveRegion="polite"
              style={[
                styles.toast,
                shadows.card,
                {
                  backgroundColor: colors.text,
                  opacity,
                  transform: [{ translateY }],
                },
              ]}
            >
              {toast.loading ? (
                <ActivityIndicator
                  color={colors.background}
                  size={16}
                />
              ) : (
                <Icon
                  color={colors.background}
                  size={20}
                  strokeWidth={2.2}
                />
              )}
              <Text
                numberOfLines={2}
                style={[
                  typography.bodySmall,
                  styles.message,
                  { color: colors.background },
                ]}
              >
                {toast.message}
              </Text>
              {toast.action ? (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    toast.action?.onPress();
                    dismissToast();
                  }}
                >
                  <Text
                    style={[
                      typography.label,
                      { color: colors.lime },
                    ]}
                  >
                    {toast.action.label}
                  </Text>
                </Pressable>
              ) : null}
            </Animated.View>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast 必须在 ToastProvider 内使用");
  }

  return context;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  viewport: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    zIndex: 100,
  },
  toast: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  message: {
    flex: 1,
  },
});
