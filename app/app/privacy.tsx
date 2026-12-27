import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ChartNoAxesColumnIncreasing,
  Database,
  ShieldCheck,
} from "lucide-react-native";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { PrivacyDisclosure } from "@/components/PrivacyDisclosure";
import { Screen } from "@/components/Screen";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAppStore } from "@/stores/use-app-store";
import {
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

const explanationRows = [
  {
    key: "collect",
    title: "采集边界",
    detail: "首版不采集真实健康数据、录音或定位，只处理模拟或主动提供的信息。",
    icon: Database,
  },
  {
    key: "analysis",
    title: "分析方式",
    detail: "状态在本地整理成匿名等级，不使用“异常”或“健康分”等医疗化表达。",
    icon: ChartNoAxesColumnIncreasing,
  },
  {
    key: "control",
    title: "随时可控",
    detail: "你可以随时撤回；撤回后，匿名状态等级不再参与后续匹配。",
    icon: ShieldCheck,
  },
] as const;

export default function PrivacyScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { colors } = useAppTheme();
  const privacyDecision = useAppStore(
    (state) => state.privacyDecision,
  );
  const setPrivacyDecision = useAppStore(
    (state) => state.setPrivacyDecision,
  );

  const grantAndContinue = async () => {
    await setPrivacyDecision("granted");
    router.replace("/status");
  };

  const deferAndContinue = async () => {
    await setPrivacyDecision("deferred");
    router.replace("/status");
  };

  const withdraw = async () => {
    await setPrivacyDecision("deferred");
    showToast({
      message: "已撤回授权，匿名状态等级不再参与匹配",
      tone: "success",
    });
  };

  return (
    <Screen
      title="先把隐私说清楚"
      subtitle="开启不等于交出原始数据。你只需要决定，是否让匿名状态等级参与匹配。"
      variant="action"
      showBack={privacyDecision !== "undecided"}
      navActions={[]}
      bottomAction={
        privacyDecision === "granted" ? (
          <View style={styles.buttonStack}>
            <Button
              fullWidth
              label="继续使用"
              onPress={() => router.replace("/status")}
            />
            <Button
              fullWidth
              label="撤回授权并停止上传"
              onPress={() => void withdraw()}
              variant="secondary"
            />
          </View>
        ) : (
          <View style={styles.buttonStack}>
            <Button
              fullWidth
              label="允许并继续"
              onPress={() => void grantAndContinue()}
            />
            <Button
              fullWidth
              label="暂不开启"
              onPress={() => void deferAndContinue()}
              variant="text"
            />
          </View>
        )
      }
    >
      <StatusBadge
        label={
          privacyDecision === "granted"
            ? "已开启匿名匹配"
            : privacyDecision === "deferred"
              ? "当前未开启"
              : "由你决定"
        }
        tone={
          privacyDecision === "granted"
            ? "success"
            : privacyDecision === "deferred"
              ? "warning"
              : "privacy"
        }
        size="large"
      />

      <Card>
        <Text style={[typography.section, { color: colors.text }]}>
          你会得到什么
        </Text>
        <Text
          style={[
            typography.body,
            styles.cardBody,
            { color: colors.textMuted },
          ]}
        >
          根据匿名状态等级给出更合适的状态建议，并在约练匹配时只展示可解释的理由。
        </Text>
        <Text
          style={[
            typography.body,
            styles.cardBody,
            { color: colors.textMuted },
          ]}
        >
          阿里云接口凭证只保存在后端环境变量中，客户端不会保存 Key。
        </Text>
      </Card>

      <View style={styles.rows}>
        {explanationRows.map((row) => {
          const Icon = row.icon;

          return (
            <View key={row.key} style={styles.row}>
              <View
                style={[
                  styles.rowIcon,
                  { backgroundColor: colors.surfaceSoft },
                ]}
              >
                <Icon
                  color={colors.brandStrong}
                  size={20}
                  strokeWidth={2.2}
                />
              </View>
              <View style={styles.rowCopy}>
                <Text
                  style={[typography.section, { color: colors.text }]}
                >
                  {row.title}
                </Text>
                <Text
                  style={[
                    typography.bodySmall,
                    { color: colors.textMuted },
                  ]}
                >
                  {row.detail}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <PrivacyDisclosure variant="action" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardBody: {
    marginTop: spacing.xs,
  },
  rows: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.icon,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
  buttonStack: {
    gap: spacing.xs,
  },
});
