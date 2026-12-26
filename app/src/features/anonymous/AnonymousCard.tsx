import React from 'react';
import { Text, View } from 'react-native';
import type { AnonymousPost } from './anonymousTypes';
import { Button, s, colors } from '../components/UI';
const intensityLabel = { low: '轻松', medium: '适中', high: '较强' };
/** 只渲染匿名展示字段，正文自然换行。 */
export function AnonymousCard({
  post,
  onReport,
  reported = false,
}: {
  post: AnonymousPost;
  onReport: () => void;
  reported?: boolean;
}) {
  return (
    <View style={s.card}>
      <View style={s.spread}>
        <Text style={s.head}>匿名搭子</Text>
        <Text style={s.muted}>{post.createdAt}</Text>
      </View>
      <View style={s.row}>
        <Text style={{ color: colors.primary, fontWeight: '700' }}>{post.activityType}</Text>
        <Text
          style={{
            color: '#047857',
            backgroundColor: '#D1FAE5',
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 12,
          }}
        >
          {intensityLabel[post.intensity]}强度
        </Text>
      </View>
      <Text style={s.body}>{post.content}</Text>
      <View style={s.spread}>
        <Text style={s.muted}>♡ {post.likeCount} 人点赞</Text>
        <Button tone="link" label="举报" onPress={onReport} />
      </View>
      {reported && (
        <Text accessibilityRole="alert" style={{ color: '#047857' }}>
          举报已提交，感谢你的反馈。
        </Text>
      )}
    </View>
  );
}
