import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Button, Card } from "@/components";
import { useAppTheme } from "@/theme";
import { Chip, useStyles } from "../components/UI";
import { FEEDBACK_TAGS, type FeedbackPayload } from "./feedbackTypes";
import { feedbackPayloadSchema } from "./feedbackSchema";

interface Props {
  id: string;
  buddies?: readonly { id: string; name: string }[];
  onSubmit: (value: FeedbackPayload) => void;
  loading?: boolean;
  error?: string;
}
/** 表单随记录切换重建，提交失败时保留评分、标签和输入。 */
export function FeedbackForm({
  id,
  onSubmit,
  loading = false,
  error,
  buddies = [],
}: Props) {
  const s = useStyles();
  const { colors } = useAppTheme();
  const [perceivedIntensity, setIntensity] = useState<number>();
  const [fatigueAfter, setFatigue] = useState<number>();
  const [willingToRepeat, setRepeat] = useState<boolean>();
  const [buddyId, setBuddyId] = useState(
    buddies.length === 1 ? buddies[0]?.id : undefined,
  );
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const selected = !buddies.length || buddies.some((b) => b.id === buddyId);
  const parsed = feedbackPayloadSchema.safeParse({
    id,
    buddyId,
    rating,
    tags,
    comment,
    perceivedIntensity,
    fatigueAfter,
    willingToRepeat,
  });
  function toggle(tag: string) {
    setTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    );
  }
  return (
    <Card style={[s.card, { gap: 16 }]}>
      {buddies.length > 1 && (
        <View>
          <Text style={s.head}>选择要评价的搭子</Text>
          <Text style={s.muted}>每场约练只能提交一次，请选择一位搭子。</Text>
          <View style={s.row}>
            {buddies.map((buddy) => (
              <Chip
                key={buddy.id}
                label={buddy.name}
                selected={buddy.id === buddyId}
                disabled={loading}
                onPress={() => setBuddyId(buddy.id)}
              />
            ))}
          </View>
        </View>
      )}
      <View>
        <Text style={s.head}>给这次的搭子打分</Text>
        <View style={s.spread}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable
              cssInterop={false}
              key={value}
              accessibilityRole="button"
              accessibilityLabel={value + " 星"}
              accessibilityState={{ selected: rating === value, disabled: loading }}
              disabled={loading}
              onPress={() => setRating(value)}
              style={({ pressed }) => ({
                opacity: pressed ? 0.6 : 1,
                paddingVertical: 6,
                paddingHorizontal: 2,
              })}
            >
              <Text
                style={{
                  fontSize: 34,
                  color: rating >= value ? colors.warning : colors.border,
                }}
              >
                ★
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.muted}>{rating ? rating + " 星" : "请先选择星级"}</Text>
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
      <Text style={s.head}>运动强度（选填，1 轻松至 5 吃力）</Text>
      <View style={s.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Chip
            key={n}
            label={"强度 " + n}
            selected={perceivedIntensity === n}
            disabled={loading}
            onPress={() => setIntensity(n === perceivedIntensity ? undefined : n)}
          />
        ))}
      </View>
      <Text style={s.head}>运动后疲惫程度（选填，1 低至 5 高）</Text>
      <View style={s.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Chip
            key={n}
            label={"疲惫 " + n}
            selected={fatigueAfter === n}
            disabled={loading}
            onPress={() => setFatigue(n === fatigueAfter ? undefined : n)}
          />
        ))}
      </View>
      <Text style={s.head}>愿意再来一次吗？（选填）</Text>
      <View style={s.row}>
        {[true, false].map((value) => (
          <Chip
            key={String(value)}
            label={value ? "愿意" : "暂时不想"}
            selected={willingToRepeat === value}
            disabled={loading}
            onPress={() => setRepeat(willingToRepeat === value ? undefined : value)}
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
        placeholderTextColor={colors.textMuted}
        placeholder="分享一下这次运动体验…"
        style={s.field}
      />
      <Text style={[s.muted, { textAlign: "right" }]}>{comment.length}/300</Text>
      {error && (
        <Text accessibilityRole="alert" style={s.danger}>
          {error}
        </Text>
      )}
      <Button
        label={loading ? "提交中…" : error ? "重试" : "提交反馈"}
        fullWidth
        loading={loading}
        disabled={!parsed.success || !selected}
        onPress={() => {
          if (parsed.success && selected && !loading) onSubmit(parsed.data);
        }}
      />
    </Card>
  );
}
