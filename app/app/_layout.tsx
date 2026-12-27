import "../src/global.css";

import { useEffect } from "react";
import { Stack } from "expo-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ToastProvider } from "@/components/Toast";
import { queryClient } from "@/lib/query-client";
import { useAppStore } from "@/stores/use-app-store";
import { ThemeProvider } from "@/theme";

export default function RootLayout() {
  const hydrate = useAppStore((state) => state.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <Stack
              screenOptions={{
                animation: "fade",
                headerShown: false,
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="privacy" />
              <Stack.Screen name="booking/index" />
              <Stack.Screen name="booking/match" />
              <Stack.Screen name="booking/room" />
              <Stack.Screen name="status" />
              <Stack.Screen name="components" />
            </Stack>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
