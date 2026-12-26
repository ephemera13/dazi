import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Button, Chip, colors, s } from '../components/UI';
import { FEEDBACK_TAGS, type FeedbackPayload } from './feedbackTypes';
import { feedbackPayloadSchema } from './feedbackSchema';

interface Props {
  id: string;
  onSubmit: (value: FeedbackPayload) => void;
  loading?: boolean;
  error?: string;
}
/** 表单随记录切换重建，提交失败时保留评分、标签和输入。 */
export function FeedbackForm({ id, onSubmit, loading = false, error }: Props) {
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const parsed = feedbackPayloadSchema.safeParse({ id, rating, tags, comment });
  function toggle(tag: string) {
    setTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    );
  }
  return (
    <View style={[s.card, { gap: 16 }]}>
      <View>
        <Text style={s.head}>这次体验怎么样？</Text>
        <View style={s.row}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable
              cssInterop={false}
              key={value}
              accessibilityRole="button"
              accessibilityLabel={value + ' 星'}
              accessibilityState={{ selected: rating === value, disabled: loading }}
              disabled={loading}
              onPress={() => setRating(value)}
              style={({ pressed }) => ({
                opacity: pressed ? 0.6 : 1,
                paddingVertical: 6,
                paddingHorizontal: 2,
              })}
            >
              <Text style={{ fontSize: 34, color: rating >= value ? colors.warning : '#CBD5E1' }}>
                ★
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.muted}>{rating ? rating + ' 星' : '请先选择星级'}</Text>
      </View>
      <Text style={s.head}>选择感受（可多选）</Text>
      <View style={s.row}>
        {FEEDBACK_TAGS.map((tag) => (
          <Chip
            key={tag}
            label={tag}
            disabled={loading}
            selected={tags.includes(tag)}
            onPress={() => toggle(tag)}
          />
        ))}
      </View>
      <Text style={s.head}>文字反馈（选填）</Text>
      <TextInput
        accessibilityLabel="文字反馈"
        editable={!loading}
        multiline
        maxLength={300}
        value={comment}
        onChangeText={(value) => setComment(value.slice(0, 300))}
        placeholder="分享一下这次运动体验…"
        style={s.field}
      />
      <Text style={[s.muted, { textAlign: 'right' }]}>{comment.length}/300</Text>
      {error && (
        <Text accessibilityRole="alert" style={s.danger}>
          {error}
        </Text>
      )}
      <Button
        label={error ? '重试' : '提交反馈'}
        busy={loading}
        disabled={!parsed.success}
        onPress={() => {
          if (parsed.success && !loading) onSubmit(parsed.data);
        }}
      />
    </View>
  );
}
