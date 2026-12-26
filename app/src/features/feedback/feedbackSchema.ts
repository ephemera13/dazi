import { z } from 'zod';

const rated = z.number().int().min(1).max(5);
const base = z.object({
  id: z.string().trim().min(1),
  roomId: z.string().trim().min(1),
  partnerName: z.string().trim().min(1),
  activityType: z.string().trim().min(1),
  completedAt: z.string().min(1),
  tags: z.array(z.string().min(1)),
  comment: z.string().max(300),
});
// 未评分的记录没有 rating，任何实际评分都必须为 1 至 5 的整数。
export const feedbackRecordSchema = z.union([
  base.extend({ status: z.literal('completed'), submittedAt: z.string().min(1), rating: rated }),
  base.extend({
    status: z.enum(['completed', 'cancelled', 'missed']),
    submittedAt: z.undefined().optional(),
    rating: z.undefined().optional(),
  }),
]);
export const feedbackPayloadSchema = base
  .pick({ id: true, tags: true, comment: true })
  .extend({ rating: rated });
