import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  CloudOff,
  Leaf,
  type LucideIcon,
} from "lucide-react-native";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";
import {
  motion,
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

type StateCardProps = {
  kind: "loading" | "empty" | "error";
  title: string;
  description: string;
  loadingDetail?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
};

const stateCopy: Record<
  StateCardProps["kind"],
  { label: string; tone: "privacy" | "recovery" | "danger"; icon: LucideIcon }
> = {
  loading: {
    label: "正在整理",
    tone: "privacy",
    icon: Leaf,
  },
  empty: {
    label: "慢慢来",
    tone: "recovery",
    icon: Leaf,
  },
  error: {
    label: "暂时没连上",
    tone: "danger",
    icon: CloudOff,
  },
};

export function StateCard({
  kind,
  title,
  description,
  loadingDetail,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}: StateCardProps) {
  const { colors } = useAppTheme();
  const copy = stateCopy[kind];
  const Icon = copy.icon;

  return (
    <Card emphasis="state">
      <StatusBadge label={copy.label} tone={copy.tone} />
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: colors.surfaceSoft },
        ]}
      >
        {kind === "loading" ? (
          <ActivityIndicator color={colors.brand} size={32} />
        ) : (
          <Icon color={colors.brandStrong} size={32} strokeWidth={2} />
        )}
      </View>
      <Text
        style={[
          typography.title,
          styles.title,
          { color: colors.text },
        ]}
      >
        {title}
      </Text>
      <Text style={[typography.body, { color: colors.textMuted }]}>
        {kind === "error" && !description.includes("记录仍在")
          ? `记录仍在。${description}`
          : description}
      </Text>
      {kind === "loading" && loadingDetail ? (
        <DelayedLoadingDetail detail={loadingDetail} />
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.actions}>
          <Button
            label={actionLabel}
            onPress={onAction}
            variant={kind === "error" ? "primary" : "secondary"}
          />
          {secondaryActionLabel && onSecondaryAction ? (
            <Button
              label={secondaryActionLabel}
              onPress={onSecondaryAction}
              variant="text"
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function DelayedLoadingDetail({ detail }: { detail: string }) {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(
      () => setVisible(true),
      motion.loadingExplainAfterMs,
    );
    return () => clearTimeout(timer);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <Text
      style={[
        typography.bodySmall,
        styles.loadingDetail,
        { color: colors.textMuted },
      ]}
    >
      {detail}
    </Text>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: radii.icon,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.lg,
  },
  title: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  loadingDetail: {
    marginTop: spacing.sm,
  },
  actions: {
    marginTop: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
  },
});
