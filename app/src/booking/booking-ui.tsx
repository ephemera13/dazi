import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { spacing, typography, useAppTheme } from "@/theme";

/** 一行“标签 + 内容”，用来展示约练信息 */
export function InfoRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.row}>
      <Text style={[typography.bodySmall, styles.label, { color: colors.textMuted }]}>
        {label}
      </Text>
      <View style={styles.value}>{children}</View>
    </View>
  );
}

/** 一行“标签 + 当前值 + 修改”，点击修改时调用 onPress */
export function EditableRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.row}>
      <Text style={[typography.bodySmall, styles.label, { color: colors.textMuted }]}>
        {label}
      </Text>
      <View style={styles.value}>
        <Text style={[typography.body, { color: colors.text }]}>{value}</Text>
      </View>
      <Button label="修改" onPress={onPress} variant="text" />
    </View>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();

  return (
    <Text style={[typography.section, { color: colors.text }]}>{children}</Text>
  );
}

/** 竖排排列的一组操作 */
export function Actions({ children }: { children: React.ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

export const bookingStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  label: {
    width: 56,
  },
  value: {
    flex: 1,
  },
  actions: {
    gap: spacing.sm,
  },
});

const styles = bookingStyles;
