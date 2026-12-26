import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { WeeklyReportScreen } from '../src/features/weekly/WeeklyReportScreen';
/** 导航栏已处理顶部安全区。 */
export default function Route() {
  const router = useRouter();

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
    >
      <WeeklyReportScreen onAnonymous={() => router.push('/anonymous')} />
    </SafeAreaView>
  );
}
