import type { AnonymousPost } from "./anonymousTypes";
/** 仅演示路由使用本地样本，联调正文由 B 预审。 */
export const anonymousPosts: AnonymousPost[] = [
  {
    id: "anon-1",
    activityType: "校园慢跑",
    intensity: "low",
    content: "第一次约练，慢慢跑也很开心。",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    anonymous: true,
    likeCount: 12,
  },
  {
    id: "anon-2",
    activityType: "羽毛球",
    intensity: "moderate",
    content:
      "今天的运动量刚刚好，聊得很轻松。下次想试试更长一点的路线，也希望能找到节奏差不多的伙伴一起坚持。".repeat(
        4,
      ),
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    anonymous: true,
    likeCount: 8,
  },
];
