import '../global.css';
import React from 'react';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
const client = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
});
/** 独立演示的根组件，集成时复用 A 的 Provider。 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <Stack
          screenOptions={{
            headerTintColor: '#2563EB',
            headerShadowVisible: false,
            contentStyle: { backgroundColor: '#F8FAFC' },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: '演示首页' }} />
          <Stack.Screen name="feedback" options={{ title: '约练记录' }} />
          <Stack.Screen name="weekly" options={{ title: '运动回顾' }} />
          <Stack.Screen name="anonymous" options={{ title: '搭子广场' }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
