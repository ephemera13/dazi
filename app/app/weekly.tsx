import { useLocalSearchParams, useRouter } from "expo-router";
import { WeeklyReportScreen } from "@/features/weekly/WeeklyReportScreen";
export default function WeeklyRoute() {
  const router = useRouter();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  return (
    <WeeklyReportScreen
      demo={__DEV__ && demo === "1"}
      onAnonymous={() => router.push("/anonymous")}
      onPrivacy={() => router.push("/privacy")}
    />
  );
}
