import { useLocalSearchParams } from "expo-router";
import { AnonymousFeedScreen } from "@/features/anonymous/AnonymousFeedScreen";

export default function AnonymousRoute() {
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const local = __DEV__ && demo === "1";
  return <AnonymousFeedScreen key={local ? "demo" : "server"} demo={local} />;
}
