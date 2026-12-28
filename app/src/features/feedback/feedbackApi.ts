import { ApiError } from "@/lib/api-client";
import { DEMO_USER_ID } from "@/lib/state-api";
import { requestData } from "../api";
import {
  feedbackPayloadSchema,
  feedbackRecordSchema,
  receiptSchema,
} from "./feedbackSchema";
import { feedbackRecords } from "./feedbackMock";
import { request, type Options } from "../mock/mockData";
import type { FeedbackPayload, FeedbackRecord } from "./feedbackTypes";

/** B 暂无房间列表接口，此函数仅供离线场景。 */
export function getFeedbackList(options: Options = {}) {
  return request(options, (mode) =>
    feedbackRecordSchema.array().parse(mode === "empty" ? [] : feedbackRecords),
  );
}

/** 只有已完成记录可以提交，评分与主观强度分开校验。 */
export async function submitFeedback(payload: FeedbackPayload, options: Options = {}) {
  return request(
    options,
    () => {
      const valid = feedbackPayloadSchema.parse(payload);
      const index = feedbackRecords.findIndex((row) => row.id === valid.id);
      const row = feedbackRecords[index];
      if (!row) throw new Error("找不到这条约练记录。");
      if (row.status !== "completed") throw new Error("仅已完成的约练可以评分。");
      if (row.submittedAt) throw new Error("这条反馈已提交，请勿重复提交。");
      const result = feedbackRecordSchema.parse({
        ...row,
        ...valid,
        submittedAt: new Date().toISOString(),
      });
      feedbackRecords[index] = result;
      return result;
    },
    true,
  );
}

export type FeedbackReceipt = {
  record: FeedbackRecord;
  message?: string | null;
  duplicate?: boolean;
};

/** C 的 room.id 暂作会话键，B 的幂等粒度为同一用户和同一会话。 */
export async function sendRoomFeedback(
  row: FeedbackRecord,
  payload: FeedbackPayload,
): Promise<FeedbackReceipt> {
  if (row.status !== "completed" || row.submittedAt || payload.id !== row.id)
    throw new Error("该房间当前不可评分。");
  const data = feedbackPayloadSchema.parse(payload);
  // 每场只可评价一次。单人自动关联，多人必须指定房间内的一位搭子。
  const ids = row.buddyIds ?? [];
  const buddyId = data.buddyId ?? (ids.length === 1 ? ids[0] : undefined);
  if (!buddyId || !ids.includes(buddyId)) throw new Error("请选择本场约练的搭子。");
  try {
    const response = await requestData("feedback", receiptSchema, {
      user_id: DEMO_USER_ID,
      session_id: row.roomId,
      completed_at: row.completedAt,
      buddy_id: buddyId,
      completed: true,
      rating: data.rating,
      tags: data.tags,
      comment: data.comment.trim() || null,
      perceived_intensity: data.perceivedIntensity ?? null,
      willing_to_repeat: data.willingToRepeat ?? null,
      fatigue_after: data.fatigueAfter ?? null,
      skip_reason: null,
    });
    if (response.session_id !== row.roomId)
      throw new Error("返回的约练记录不匹配，请重试。");
    return {
      record: feedbackRecordSchema.parse({
        ...row,
        ...data,
        buddyId,
        submittedAt: new Date().toISOString(),
      }),
      message: response.adjustment.message,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 409)
      return { record: row, duplicate: true };
    throw error;
  }
}
