import { z } from "zod";
const rated = z.number().int().min(1).max(5);
const base = z.object({
  id: z.string().trim().min(1),
  roomId: z.string().trim().min(1),
  partnerName: z.string().trim().min(1),
  activityType: z.string().trim().min(1),
  completedAt: z.iso.datetime({ offset: true }).optional(),
  buddyIds: z.array(z.string().trim().min(1)).optional(),
  buddyId: z.string().trim().min(1).optional(),
  scheduledFor: z.string().min(1).optional(),
  tags: z.array(z.string().min(1)),
  comment: z.string().max(300),
  perceivedIntensity: rated.optional(),
  willingToRepeat: z.boolean().optional(),
  fatigueAfter: rated.optional(),
});
export const feedbackRecordSchema = z.union([
  base.extend({
    status: z.literal("completed"),
    submittedAt: z.string().min(1),
    rating: rated,
  }),
  base.extend({
    status: z.enum(["completed", "cancelled", "no_show"]),
    submittedAt: z.undefined().optional(),
    rating: z.undefined().optional(),
  }),
]);
export const feedbackPayloadSchema = base
  .pick({
    id: true,
    buddyId: true,
    tags: true,
    comment: true,
    perceivedIntensity: true,
    willingToRepeat: true,
    fatigueAfter: true,
  })
  .extend({ rating: rated });
export const receiptSchema = z.object({
  accepted: z.literal(true),
  session_id: z.string().min(1),
  adjustment: z.object({
    applied: z.boolean(),
    duration_scale: z.number().positive(),
    intensity_downgrade: z.boolean(),
    prefer_recovery: z.boolean(),
    message: z.string().nullable(),
  }),
});
