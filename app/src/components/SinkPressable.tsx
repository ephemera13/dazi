import {
  Animated,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { type PropsWithChildren, useState } from "react";

import { motion } from "@/theme";

type SinkPressableProps = Omit<PressableProps, "style"> &
  PropsWithChildren<{
    style?: StyleProp<ViewStyle>;
    contentStyle?: StyleProp<ViewStyle>;
    shadowStyle?: ViewStyle;
  }>;

export function SinkPressable({
  children,
  disabled,
  onPressIn,
  onPressOut,
  style,
  contentStyle,
  shadowStyle,
  ...pressableProps
}: SinkPressableProps) {
  const [progress] = useState(() => new Animated.Value(0));

  const animate = (toValue: number, duration: number) => {
    Animated.timing(progress, {
      toValue,
      duration,
      useNativeDriver: false,
    }).start();
  };

  const shadowOpacity = shadowStyle?.shadowOpacity;
  const elevation = shadowStyle?.elevation;

  return (
    <Animated.View
      style={[
        style,
        shadowStyle,
        {
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 2],
              }),
            },
          ],
          ...(typeof shadowOpacity === "number"
            ? {
                shadowOpacity: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [shadowOpacity, Math.max(shadowOpacity - 0.08, 0)],
                }),
              }
            : {}),
          ...(typeof elevation === "number"
            ? {
                elevation: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [elevation, Math.max(elevation - 2, 0)],
                }),
              }
            : {}),
        },
      ]}
    >
      <Pressable
        {...pressableProps}
        disabled={disabled}
        onPressIn={(event) => {
          if (!disabled) {
            animate(1, motion.pressInMs);
          }
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          if (!disabled) {
            animate(0, motion.pressOutMs);
          }
          onPressOut?.(event);
        }}
        style={[styles.content, contentStyle]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
  },
});
