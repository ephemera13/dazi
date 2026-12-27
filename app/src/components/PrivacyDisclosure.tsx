import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  BellRing,
  Database,
  ShieldCheck,
  Upload,
} from "lucide-react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import {
  radii,
  spacing,
  typography,
  useAppTheme,
} from "@/theme";

const privacyDetails = [
  {
    key: "collect",
    title: "采集",
    detail:
      "首版只使用模拟或主动提供的状态信息，不采集真实健康数据、录音或定位。",
    icon: Database,
  },
  {
    key: "analyze",
    title: "分析",
    detail:
      "状态只在本地整理成匿名等级；原始数据不参与匹配，也不会用医疗化标签描述你。",
    icon: ShieldCheck,
  },
  {
    key: "upload",
    title: "上传",
    detail:
      "匹配只接收匿名状态等级。阿里云凭证只保存在后端环境变量中，不接入第三方行为分析。",
    icon: Upload,
  },
  {
    key: "control",
    title: "控制",
    detail:
      "你可以随时撤回授权。原始语音默认不长期保存，日志里的敏感字段会先脱敏。",
    icon: BellRing,
  },
] as const;

type PrivacyDisclosureProps = {
  variant?: "browse" | "action";
};

export function PrivacyDisclosure({
  variant = "browse",
}: PrivacyDisclosureProps) {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Card>
        <Text style={[typography.body, { color: colors.text }]}>
          只使用匿名状态等级参与匹配，原始健康数据不会上传。
        </Text>
        <View style={styles.link}>
          <Button
            label="查看完整说明"
            onPress={() => setVisible(true)}
            variant="text"
          />
        </View>
      </Card>

      <BottomSheet
        onClose={() => setVisible(false)}
        title="隐私说明"
        visible={visible}
        footer={
          variant === "action" ? (
            <View style={styles.sheetFooter}>
              <Button
                fullWidth
                label="我知道了"
                onPress={() => setVisible(false)}
              />
            </View>
          ) : undefined
        }
      >
        <Text
          style={[
            typography.body,
            styles.sheetLead,
            { color: colors.textMuted },
          ]}
        >
          从采集到撤回，每一步都保持清楚和可控。
        </Text>
        <View style={styles.detailList}>
          {privacyDetails.map((item) => {
            const Icon = item.icon;

            return (
              <View key={item.key} style={styles.detailRow}>
                <View
                  style={[
                    styles.detailIcon,
                    { backgroundColor: colors.brandSoft },
                  ]}
                >
                  <Icon
                    color={colors.brandStrong}
                    size={20}
                    strokeWidth={2.2}
                  />
                </View>
                <View style={styles.detailCopy}>
                  <Text
                    style={[typography.section, { color: colors.text }]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      typography.bodySmall,
                      { color: colors.textMuted },
                    ]}
                  >
                    {item.detail}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  link: {
    marginTop: spacing.md,
  },
  sheetLead: {
    marginBottom: spacing.lg,
  },
  detailList: {
    gap: spacing.lg,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.icon,
    alignItems: "center",
    justifyContent: "center",
  },
  detailCopy: {
    flex: 1,
    gap: spacing.xxs,
  },
  sheetFooter: {
    paddingHorizontal: spacing.page,
  },
});
