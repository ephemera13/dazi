import { useLocalSearchParams, useRouter } from "expo-router";
import { FeedbackScreen } from "@/features/feedback/FeedbackScreen";

export default function FeedbackRoute() {
  const router = useRouter();
  const { roomId, demo } = useLocalSearchParams<{ roomId?: string; demo?: string }>();
  const local = __DEV__ && demo === "1";
  return (
    <FeedbackScreen
      key={local ? "demo" : roomId}
      demo={local}
      roomId={roomId}
      onWeekly={() =>
        router.push({ pathname: "/weekly", params: local ? { demo: "1" } : {} })
      }
    />
  );
}
