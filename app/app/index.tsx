import { useEffect } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { useAppStore } from "@/stores/use-app-store";
import { useAppTheme } from "@/theme";

export default function IndexScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const hydrated = useAppStore((state) => state.hydrated);
  const privacyDecision = useAppStore((state) => state.privacyDecision);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    router.replace(
      privacyDecision === "undecided" ? "/privacy" : "/status",
    );
  }, [hydrated, privacyDecision, router]);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background },
      ]}
    >
      <ActivityIndicator color={colors.brand} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
