import type { z } from "zod";
import type { feedbackPayloadSchema, feedbackRecordSchema } from "./feedbackSchema";
/** 记录保留房间成员 ID，表单只允许提交一位被评价者的 buddyId。 */
export type FeedbackRecord = z.infer<typeof feedbackRecordSchema>;
export type FeedbackPayload = z.infer<typeof feedbackPayloadSchema>;
export type FulfillmentStatus = FeedbackRecord["status"];
export const FEEDBACK_TAGS = [
  "节奏合适",
  "准时到达",
  "交流轻松",
  "运动量适中",
  "鼓励性强",
  "时间冲突",
  "临时取消",
  "其他",
] as const;
