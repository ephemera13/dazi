import { z } from "zod";
import { ACTIVITY_LABELS } from "@/booking/types";
import { requestData } from "../api";
import { request, type Options } from "../mock/mockData";
import { anonymousPosts } from "./anonymousMock";
import type { AnonymousPost } from "./anonymousTypes";

const common = z.object({
  id: z.string().trim().min(1),
  intensity: z.enum(["low", "moderate", "high"]),
  anonymous: z.literal(true),
  content: z.string().trim().min(1),
});
const date = z.iso.datetime({ offset: true });
const likes = z.number().int().nonnegative();

// 本地样本仅允许预设正文，服务端使用 B 已审核的展示字段。
const allowed = new Set(anonymousPosts.map((p) => p.content));
export const postSchema = common.extend({
  activityType: z.enum(["校园慢跑", "羽毛球", "健走", "散步"]),
  content: common.shape.content.transform((value) =>
    allowed.has(value) ? value : "该内容已隐藏，保护搭子隐私。",
  ),
  createdAt: date,
  likeCount: likes,
});

const feedSchema = z.object({
  items: z.array(
    common.extend({
      activity_type: z.enum([
        "walk",
        "run",
        "stretch",
        "mobility",
        "light_strength",
        "breathing",
      ]),
      created_at: date,
      like_count: likes,
    }),
  ),
});

/** 普通入口仅消费 B 的匿名白名单，逐字段映射，额外身份字段不进入缓存。 */
export async function getAnonymousFeed(options: Options = {}): Promise<AnonymousPost[]> {
  if (options.scenario) {
    return request(options, (mode) =>
      postSchema.array().parse(mode === "empty" ? [] : anonymousPosts),
    );
  }
  const { items } = await requestData("anonymous/feed", feedSchema);
  return items.map((item) => ({
    id: item.id,
    activityType: ACTIVITY_LABELS[item.activity_type],
    intensity: item.intensity,
    anonymous: item.anonymous,
    content: item.content,
    createdAt: item.created_at,
    likeCount: item.like_count,
  }));
}
