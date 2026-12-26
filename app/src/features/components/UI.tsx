import React, { type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 后续替换为 A 提供的公共组件
export const colors = {
  primary: '#2563EB',
  accent: '#10B981',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  line: '#E2E8F0',
  error: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
};
export const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  spread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  title: { fontWeight: '800', fontSize: 24, color: colors.ink },
  head: { fontSize: 16, fontWeight: '700', color: colors.ink },
  muted: { fontSize: 14, color: colors.muted, lineHeight: 21 },
  body: { fontSize: 15, color: colors.ink, lineHeight: 24 },
  field: {
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 96,
    color: colors.ink,
    textAlignVertical: 'top',
  },
  warning: { backgroundColor: '#FFFBEB', borderLeftWidth: 4, borderLeftColor: colors.warning },
  good: { backgroundColor: '#ECFDF5', borderLeftColor: colors.success, borderLeftWidth: 4 },
  danger: { color: '#B91C1C', lineHeight: 22 },
});
type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  tone?: 'main' | 'quiet' | 'danger' | 'link';
};
/** 由原生 Pressable 直接处理动态样式，避免 NativeWind 丢失回调样式。 */
export function Button({
  label,
  onPress,
  disabled = false,
  busy = false,
  tone = 'main',
}: ButtonProps) {
  const locked = disabled || busy;
  const color = tone === 'quiet' || tone === 'link' ? colors.primary : 'white';
  const bg = { main: colors.primary, quiet: '#EFF6FF', danger: '#DC2626', link: 'transparent' }[
    tone
  ];
  return (
    <Pressable
      cssInterop={false}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={locked}
      accessibilityState={{ disabled: locked, busy }}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        {
          minHeight: 44,
          borderRadius: 14,
          justifyContent: 'center',
          paddingHorizontal: tone === 'link' ? 4 : 16,
          paddingVertical: 10,
          backgroundColor: bg,
          opacity: locked ? 0.52 : pressed ? 0.7 : 1,
        },
      ]}
    >
      {busy && <ActivityIndicator color={color} />}
      <Text style={{ color, fontWeight: '700', fontSize: 15 }}>{busy ? '提交中…' : label}</Text>
    </Pressable>
  );
}
/** 状态标签兼容单选和多选。 */
export function Chip({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      cssInterop={false}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: selected ? '#DBEAFE' : '#F1F5F9',
        borderWidth: 1,
        borderColor: selected ? colors.primary : 'transparent',
        opacity: pressed || disabled ? 0.6 : 1,
      })}
    >
      <Text
        style={{ color: selected ? '#1D4ED8' : '#475569', fontWeight: selected ? '700' : '500' }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
/** 页面由路由提供顶部导航，内容适配横屏和软键盘。 */
export function Page({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32,
          gap: 16,
          width: '100%',
          maxWidth: 720,
          alignSelf: 'center',
        }}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
/** 弹层支持小屏滚动和系统返回，提交中禁止意外关闭。 */
export function Sheet({
  children,
  visible,
  onClose,
  busy = false,
}: {
  children: ReactNode;
  visible: boolean;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0F172A66' }}
      >
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          style={{
            backgroundColor: 'white',
            maxHeight: '90%',
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, gap: 16 }}
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
