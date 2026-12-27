import type { Intensity } from "@/booking/types";
export interface AnonymousPost {
  id: string;
  activityType: string;
  intensity: Intensity;
  content: string;
  createdAt: string;
  anonymous: true;
  likeCount: number;
}
