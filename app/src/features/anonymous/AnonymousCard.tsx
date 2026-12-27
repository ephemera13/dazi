import React from "react";
import { Text, View } from "react-native";
import type { AnonymousPost } from "./anonymousTypes";
import { Button, Card, StatusBadge } from "@/components";
import { INTENSITY_LABELS } from "@/booking/types";
import { useStyles } from "../components/UI";
/** 演示数据采用带时区的时间戳，展示相对时间。 */
function relative(date: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return minutes + " 分钟前";
  if (minutes < 1440) return Math.floor(minutes / 60) + " 小时前";
  return Math.floor(minutes / 1440) + " 天前";
}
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
  const s = useStyles();
  return (
    <Card style={s.card}>
      <View style={s.spread}>
        <Text style={s.head}>匿名搭子</Text>
        <Text style={s.muted}>{relative(post.createdAt)}</Text>
      </View>
      <View style={s.row}>
        <StatusBadge label={post.activityType} />
        <StatusBadge
          label={INTENSITY_LABELS[post.intensity]}
          tone={post.intensity === "low" ? "recovery" : post.intensity}
        />
      </View>
      <Text style={s.body}>{post.content}</Text>
      <View style={s.spread}>
        <Text style={s.muted}>♡ {post.likeCount} 人点赞</Text>
        <Button variant="text" label="举报" onPress={onReport} />
      </View>
      {reported && (
        <Text accessibilityRole="alert" style={s.good}>
          举报已在本地记录，未发送至平台。
        </Text>
      )}
    </Card>
  );
}
