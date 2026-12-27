import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AudioWaveform,
  Mic,
  X,
} from "lucide-react-native";

import { SinkPressable } from "@/components/SinkPressable";
import {
  iconSizes,
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

type InputMode = "text" | "listening" | "parsing";

type InputBarProps = {
  value?: string;
  onChangeText?: (value: string) => void;
  mode?: InputMode;
  placeholder?: string;
  error?: string;
  elapsedSeconds?: number;
  disabled?: boolean;
  onSubmit?: () => void;
  onStartVoice?: () => void;
  onCancelVoice?: () => void;
};

export function InputBar({
  value = "",
  onChangeText,
  mode = "text",
  placeholder = "说说今天想怎么动一动",
  error,
  elapsedSeconds = 0,
  disabled = false,
  onSubmit,
  onStartVoice,
  onCancelVoice,
}: InputBarProps) {
  const { colors } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);
  const hasError = Boolean(error);
  const borderColor = hasError
    ? colors.danger
    : isFocused
      ? colors.brand
      : colors.border;
  const borderWidth = hasError || isFocused ? 2 : 1;

  const timeLabel = `${String(Math.floor(elapsedSeconds / 60)).padStart(
    2,
    "0",
  )}:${String(elapsedSeconds % 60).padStart(2, "0")}`;

  return (
    <View>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor,
            borderWidth,
            borderRadius: mode === "text" ? radii.input : radii.pill,
            opacity: disabled ? 0.58 : 1,
          },
        ]}
      >
        {mode === "text" ? (
          <>
            <TextInput
              accessibilityLabel="约练内容"
              editable={!disabled}
              maxLength={160}
              onBlur={() => setIsFocused(false)}
              onChangeText={onChangeText}
              onFocus={() => setIsFocused(true)}
              onSubmitEditing={onSubmit}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted2}
              returnKeyType="send"
              style={[styles.input, typography.body, { color: colors.text }]}
              value={value}
            />
            <SinkPressable
              accessibilityLabel="开始语音输入"
              accessibilityRole="button"
              disabled={disabled}
              onPress={onStartVoice}
              style={[
                styles.iconButton,
                { backgroundColor: colors.brandSoft },
              ]}
              contentStyle={styles.iconButtonContent}
            >
              <Mic
                color={colors.brandStrong}
                size={iconSizes.primary}
                strokeWidth={2.2}
              />
            </SinkPressable>
          </>
        ) : null}

        {mode === "listening" ? (
          <View style={styles.modeContent}>
            <AudioWaveform
              color={colors.brandStrong}
              size={iconSizes.primary}
              strokeWidth={2.2}
            />
            <Text
              accessibilityLabel={`正在聆听，${timeLabel}`}
              style={[typography.button, { color: colors.text }]}
            >
              {timeLabel}
            </Text>
            <View style={styles.listeningSpacer} />
            <SinkPressable
              accessibilityLabel="取消语音输入"
              accessibilityRole="button"
              onPress={onCancelVoice}
              style={[
                styles.iconButton,
                { backgroundColor: colors.surfaceSoft },
              ]}
              contentStyle={styles.iconButtonContent}
            >
              <X
                color={colors.textMuted}
                size={iconSizes.primary}
                strokeWidth={2.2}
              />
            </SinkPressable>
          </View>
        ) : null}

        {mode === "parsing" ? (
          <View style={styles.modeContent}>
            <ActivityIndicator color={colors.brand} size={iconSizes.list} />
            <Text
              accessibilityLiveRegion="polite"
              style={[typography.button, { color: colors.text }]}
            >
              正在理解…
            </Text>
          </View>
        ) : null}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[
            typography.bodySmall,
            styles.error,
            { color: colors.danger },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 56,
    paddingHorizontal: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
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
  modeContent: {
    flex: 1,
    minHeight: 54,
    paddingHorizontal: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  listeningSpacer: {
    flex: 1,
  },
  error: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
