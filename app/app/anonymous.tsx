import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnonymousFeedScreen } from '../src/features/anonymous/AnonymousFeedScreen';
/** 导航栏已处理顶部安全区。 */
export default function Route() {
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
    >
      <AnonymousFeedScreen />
    </SafeAreaView>
  );
}
