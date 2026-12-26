import { View } from "react-native";
import { useRouter } from "expo-router";
import { ShieldCheck } from "lucide-react-native";

import { Button } from "@/components/Button";
import { PrivacyDisclosure } from "@/components/PrivacyDisclosure";
import { Screen } from "@/components/Screen";
import { StateCard } from "@/components/StateCard";
import { StatusCard } from "@/components/StatusCard";
import { statusPreview } from "@/fixtures/status-preview";
import { useAppStore } from "@/stores/use-app-store";

export default function StatusScreen() {
  const router = useRouter();
  const privacyDecision = useAppStore(
    (state) => state.privacyDecision,
  );
  const privacyGranted = privacyDecision === "granted";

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
      {privacyGranted ? (
        <StatusCard
          conclusion={statusPreview.conclusion}
          microAction={statusPreview.microAction}
          reasons={statusPreview.reasons}
          updatedLabel={statusPreview.updatedLabel}
        />
      ) : (
        <StateCard
          kind="empty"
          title="今天先不分析"
          description="授权没有开启，你可以继续使用不涉及上传的内容。准备好了再回来。"
          actionLabel="查看隐私授权"
          onAction={() => router.push("/privacy")}
        />
      )}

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
