import { z } from 'zod';
import { anonymousPosts } from './anonymousMock';
import { request, type Options } from '../mock/mockData';

// 仅放行审核过的演示正文、运动类别和时间。联调时改用服务端脱敏后的展示字段。
const allowed = new Set(anonymousPosts.map((p) => p.content));
export const postSchema = z.object({
  id: z.string().min(1),
  activityType: z.enum(['校园慢跑', '羽毛球', '健走', '散步']),
  intensity: z.enum(['low', 'medium', 'high']),
  anonymous: z.literal(true),
  content: z
    .string()
    .transform((value) => (allowed.has(value) ? value : '该内容已隐藏，保护搭子隐私。')),
  createdAt: z.string().regex(/^(今天|昨天) [0-2]\d:[0-5]\d$/),
  likeCount: z.number().int().nonnegative(),
});
/** 只返回匿名展示字段，自动去除多余键。 */
export function getAnonymousFeed(options: Options = {}) {
  return request(options, (mode) =>
    postSchema.array().parse(mode === 'empty' ? [] : anonymousPosts),
  );
}
