import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FeedbackScreen } from '../src/features/feedback/FeedbackScreen';
/** 导航栏已处理顶部安全区。 */
export default function Route() {
  const router = useRouter();
  const { roomId } = useLocalSearchParams<{ roomId?: string }>();
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
    >
      <FeedbackScreen roomId={roomId} onWeekly={() => router.push('/weekly')} />
    </SafeAreaView>
  );
}
