import { View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react-native";

import { Button } from "@/components/Button";
import { PrivacyDisclosure } from "@/components/PrivacyDisclosure";
import { Screen } from "@/components/Screen";
import { StateCard } from "@/components/StateCard";
import { StatusCard } from "@/components/StatusCard";
import {
  DEMO_USER_ID,
  evaluateState,
  toStatusPresentation,
} from "@/lib/state-api";
import { useAppStore } from "@/stores/use-app-store";

export default function StatusScreen() {
  const router = useRouter();
  const privacyDecision = useAppStore(
    (state) => state.privacyDecision,
  );
  const privacyGranted = privacyDecision === "granted";
  const stateQuery = useQuery({
    queryKey: ["state", "today", DEMO_USER_ID],
    queryFn: () => evaluateState(DEMO_USER_ID),
    enabled: privacyGranted,
  });
  const presentation = stateQuery.data
    ? toStatusPresentation(stateQuery.data)
    : null;

  return (
    <Screen
      title="今天的状态"
      subtitle="把建议放轻一点，只选一个现在做得到的小动作。"
      navActions={[
        {
          icon: ShieldCheck,
          label: "管理隐私授权",
          onPress: () => router.push("/privacy"),
        },
      ]}
    >
      {!privacyGranted ? (
        <StateCard
          kind="empty"
          title="今天先不分析"
          description="授权没有开启，你可以继续使用不涉及上传的内容。准备好了再回来。"
          actionLabel="查看隐私授权"
          onAction={() => router.push("/privacy")}
        />
      ) : stateQuery.isPending ? (
        <StateCard
          kind="loading"
          title="正在整理今天的状态"
          description="正在结合睡眠、恢复和活动情况，准备一个现在做得到的小动作。"
          loadingDetail="需要再等一会儿，页面结构会保留，不会遮住其他内容。"
        />
      ) : stateQuery.isError && !presentation ? (
        <StateCard
          kind="error"
          title="暂时没连上"
          description="今天的状态没有取回来，请稍后再试一次。"
          actionLabel="重新加载"
          onAction={() => void stateQuery.refetch()}
          secondaryActionLabel="管理隐私授权"
          onSecondaryAction={() => router.push("/privacy")}
        />
      ) : presentation ? (
        <StatusCard
          conclusion={presentation.conclusion}
          microAction={presentation.microAction ?? undefined}
          reasons={presentation.reasons}
          updatedLabel="刚刚更新"
        />
      ) : (
        <StateCard
          kind="empty"
          title="暂时没有状态建议"
          description="当前没有可展示的状态结果，可以重新加载一次。"
          actionLabel="重新加载"
          onAction={() => void stateQuery.refetch()}
        />
      )}

      <View>
        <Button
          fullWidth
          label="发起约练"
          onPress={() => router.push("/booking")}
        />
      </View>

      <Button fullWidth variant="secondary" label="运动周报" onPress={() => router.push("/weekly")} />
      {__DEV__ ? (
        <Button
          label="反馈演示"
          variant="text"
          onPress={() => router.push({ pathname: "/feedback", params: { demo: "1" } })}
        />
      ) : null}

      <PrivacyDisclosure variant="browse" />

      <View>
        <Button
          label="管理隐私授权"
          onPress={() => router.push("/privacy")}
          variant="text"
        />
      </View>
    </Screen>
  );
}
