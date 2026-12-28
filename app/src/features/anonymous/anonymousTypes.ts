import type { Intensity } from "@/booking/types";
/** 白名单展示模型，不包含用户 ID、学校、头像等身份字段。 */
export interface AnonymousPost {
  id: string;
  activityType: string;
  intensity: Intensity;
  content: string;
  createdAt: string;
  anonymous: true;
  likeCount: number;
}
