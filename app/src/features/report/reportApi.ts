import { z } from "zod";
import { blockedUsers, submittedReports } from "./reportMock";
import { REPORT_REASONS, type BlockPayload, type ReportPayload } from "./reportTypes";
import { request, type Options } from "../mock/mockData";

export const reportSchema = z.object({
  targetType: z.enum(["user", "room", "feedback"]),
  targetId: z.string().trim().min(1),
  reason: z.enum(REPORT_REASONS),
  description: z.string().max(200).optional(),
});
const blockSchema = z.object({
  targetUserId: z.string().trim().min(1),
  blocked: z.boolean(),
});

/** 保存举报并拦截同一目标的重复内容。 */
export function submitReport(payload: ReportPayload, options: Options = {}) {
  return request(
    options,
    () => {
      const valid = reportSchema.parse(payload);
      if (
        submittedReports.some(
          (r) =>
            r.targetType === valid.targetType &&
            r.targetId === valid.targetId &&
            r.reason === valid.reason &&
            r.description === valid.description,
        )
      )
        throw new Error("相同举报已提交。");
      submittedReports.push(valid);
      return valid;
    },
    true,
  );
}
/** 同一用户只保留最新的拉黑状态。 */
export function blockUser(payload: BlockPayload, options: Options = {}) {
  return request(
    options,
    () => {
      const valid = blockSchema.parse(payload);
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
