import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { ExplanationCard } from "@/components/ExplanationCard";
import { InputBar } from "@/components/InputBar";
import { MatchingReasonCard } from "@/components/MatchingReasonCard";
import { PrivacyDisclosure } from "@/components/PrivacyDisclosure";
import { Screen } from "@/components/Screen";
import { StateCard } from "@/components/StateCard";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusCard } from "@/components/StatusCard";
import { useToast } from "@/components/Toast";
import { WeeklyReportCard } from "@/components/WeeklyReportCard";
import { statusPreview } from "@/fixtures/status-preview";
import { spacing, typography, useAppTheme } from "@/theme";

export default function ComponentPreviewScreen() {
  const { showToast } = useToast();
  const [text, setText] = useState("晚饭后想找个搭子轻松走一走");
  const [sheetVisible, setSheetVisible] = useState(false);

  return (
    <Screen
      title="公共组件预览"
      subtitle="这是 A 角色交付给 B/C/D 引用和视觉走查的示例页。"
    >
      <Section title="按钮 B4">
        <View style={styles.wrap}>
          <Button label="发起约练" onPress={() => undefined} />
          <Button
            label="加入约练"
            onPress={() => undefined}
            variant="secondary"
          />
          <Button
            label="查看全部"
            onPress={() => undefined}
            variant="text"
          />
          <Button disabled label="暂不可用" onPress={() => undefined} />
          <Button loading label="正在准备" onPress={() => undefined} />
        </View>
      </Section>

      <Section title="标签 L3">
        <View style={styles.wrap}>
          <StatusBadge label="恢复一下" tone="recovery" />
          <StatusBadge label="稳一稳" tone="moderate" size="large" />
          <StatusBadge label="往前一步" tone="high" />
          <StatusBadge label="已签到" tone="success" />
          <StatusBadge label="隐私保护" tone="privacy" />
        </View>
      </Section>

      <Section title="核心卡片 C4">
        <StatusCard
          conclusion={statusPreview.conclusion}
          microAction={statusPreview.microAction}
          reasons={statusPreview.reasons}
          updatedLabel={statusPreview.updatedLabel}
        />
        <MatchingReasonCard
          partnerName="小叶"
          sharedActivity="晚饭后 · 轻松散步"
          reasons={[
            {
              conclusion: "节奏接近",
              detail: "都偏好低强度、能正常聊天的活动节奏。",
            },
            {
              conclusion: "时间合拍",
              detail: "可约练时间有 40 分钟重合，不需要赶路。",
            },
          ]}
        />
        <WeeklyReportCard
          adjustment="下周保留两次轻松散步，不再额外加量。"
          completed={[
            { label: "完成约练", value: "2 次" },
            { label: "履约签到", value: "3 次" },
          ]}
          summary="这周的节奏很稳，身体也留有余地。"
        />
      </Section>

      <Section title="可解释依据 X1">
        <ExplanationCard
          title="为什么这样建议"
          reasons={statusPreview.reasons}
        />
      </Section>

      <Section title="输入条 F2">
        <InputBar
          onChangeText={setText}
          onSubmit={() =>
            showToast({
              message: "文字已收到，下一步交给约练解析",
              tone: "success",
            })
          }
          value={text}
        />
        <InputBar
          error="还没有听清，可以再说一次，或改用文字。"
          onChangeText={setText}
          value=""
        />
        <InputBar elapsedSeconds={12} mode="listening" />
        <InputBar mode="parsing" />
      </Section>

      <Section title="状态卡 E4">
        <StateCard
          title="暂时没连上"
          description="记录仍在，请稍后再试一次。"
          kind="error"
          onAction={() =>
            showToast({
              message: "已重新尝试连接",
              tone: "info",
            })
          }
          actionLabel="重试"
        />
      </Section>

      <Section title="弹层与 Toast">
        <View style={styles.wrap}>
          <Button
            label="打开普通底部弹层"
            onPress={() => setSheetVisible(true)}
            variant="secondary"
          />
          <Button
            label="显示顶部胶囊"
            onPress={() =>
              showToast({
                message: "记录已留在本机",
                tone: "success",
                action: {
                  label: "知道了",
                  onPress: () => undefined,
                },
              })
            }
          />
        </View>
      </Section>

      <Section title="隐私说明 Y1">
        <PrivacyDisclosure />
      </Section>

      <BottomSheet
        footer={
          <View style={styles.sheetFooter}>
            <Button
              fullWidth
              label="完成"
              onPress={() => setSheetVisible(false)}
            />
          </View>
        }
        onClose={() => setSheetVisible(false)}
        title="选择一项变化"
        visible={sheetVisible}
      >
        <View style={styles.wrap}>
          <StatusBadge label="轻松散步" tone="recovery" size="large" />
          <StatusBadge label="舒缓拉伸" tone="moderate" size="large" />
          <StatusBadge label="短时快走" tone="high" size="large" />
        </View>
      </BottomSheet>
    </Screen>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.section}>
      <Text style={[typography.section, { color: colors.text }]}>
        {title}
      </Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  sectionContent: {
    gap: spacing.md,
  },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
  },
  sheetFooter: {
    paddingHorizontal: spacing.page,
  },
});
