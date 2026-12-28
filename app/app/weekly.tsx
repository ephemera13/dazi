import { useLocalSearchParams, useRouter } from "expo-router";
import { WeeklyReportScreen } from "@/features/weekly/WeeklyReportScreen";
export default function WeeklyRoute() {
  const router = useRouter();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const local = __DEV__ && demo === "1";
  return (
    <WeeklyReportScreen
      demo={local}
      onAnonymous={() =>
        router.push({ pathname: "/anonymous", params: local ? { demo: "1" } : {} })
      }
      onPrivacy={() => router.push("/privacy")}
    />
  );
}
