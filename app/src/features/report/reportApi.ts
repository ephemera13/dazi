import { z } from "zod";
import { ApiError } from "@/lib/api-client";
import { DEMO_USER_ID } from "@/lib/state-api";
import { requestData } from "../api";
import { request, type Options } from "../mock/mockData";
import { blockedUsers, submittedReports } from "./reportMock";
import {
  REPORT_REASONS,
  type BlockPayload,
  type ReportPayload,
  type ReportReceipt,
} from "./reportTypes";

const id = z.string().trim().min(1);
export const reportSchema = z.object({
  targetType: z.enum(["user", "room", "feedback"]),
  targetId: id,
  reason: z.enum(REPORT_REASONS),
  description: z.string().max(200).optional(),
});
const blockSchema = z.object({ targetUserId: id, blocked: z.boolean() });
const reportResponse = z.object({
  accepted: z.literal(true),
  report_id: id,
  target_type: reportSchema.shape.targetType,
  target_id: id,
});
const blockResponse = z.object({
  user_id: z.literal(DEMO_USER_ID),
  target_user_id: id,
  blocked: z.boolean(),
});

/** 举报按账号及目标去重。409 表示已受理，不再引导重复提交。 */
export async function submitReport(
  payload: ReportPayload,
  options: Options = {},
): Promise<ReportReceipt> {
  const valid = reportSchema.parse(payload);
  const { targetId, targetType, reason, description } = valid;
  const duplicate = { targetId, targetType, duplicate: true } as const;
  if (options.scenario) {
    return request(
      options,
      () => {
        if (
          submittedReports.some(
            (r) => r.targetType === targetType && r.targetId === targetId,
          )
        )
          return duplicate;
        submittedReports.push(valid);
        return {
          targetId,
          targetType,
          duplicate: false,
          reportId: "demo-" + submittedReports.length,
        } as const;
      },
      true,
    );
  }
  try {
    const data = await requestData("reports", reportResponse, {
      user_id: DEMO_USER_ID,
      target_type: targetType,
      target_id: targetId,
      reason,
      description: description?.trim() || null,
    });
    if (data.target_type !== targetType || data.target_id !== targetId)
      throw new Error("举报回执与目标不符，请重试。");
    return { targetId, targetType, reportId: data.report_id, duplicate: false };
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) return duplicate;
    throw error;
  }
}

/** 同一搭子的拉黑状态以回执为准，防止错误目标被标记为成功。 */
export async function blockUser(
  payload: BlockPayload,
  options: Options = {},
): Promise<BlockPayload> {
  const valid = blockSchema.parse(payload);
  if (options.scenario) {
    return request(
      options,
      () => {
        const index = blockedUsers.findIndex(
          (row) => row.targetUserId === valid.targetUserId,
        );
        if (index < 0) blockedUsers.push(valid);
        else blockedUsers[index] = valid;
        return valid;
      },
      true,
    );
  }
  const data = await requestData("blocks", blockResponse, {
    user_id: DEMO_USER_ID,
    target_user_id: valid.targetUserId,
    blocked: valid.blocked,
  });
  if (data.target_user_id !== valid.targetUserId || data.blocked !== valid.blocked)
    throw new Error("拉黑回执与请求不符，请重试。");
  return { targetUserId: data.target_user_id, blocked: data.blocked };
}
