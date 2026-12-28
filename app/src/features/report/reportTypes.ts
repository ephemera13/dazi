export type ReportTargetType = "user" | "room" | "feedback";
export interface ReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  description?: string;
}
export interface BlockPayload {
  targetUserId: string;
  blocked: boolean;
}
export const REPORT_REASONS = [
  "虚假信息",
  "骚扰或不礼貌",
  "广告或引流",
  "违规内容",
  "其他",
] as const;

/** 409 不返回举报编号，界面只提示此前已举报。 */
export type ReportReceipt = Pick<ReportPayload, "targetType" | "targetId"> &
  ({ duplicate: true } | { duplicate: false; reportId: string });
