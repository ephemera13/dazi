export type Intensity = 'low' | 'medium' | 'high';
export interface AnonymousPost {
  id: string;
  activityType: string;
  intensity: Intensity;
  content: string;
  createdAt: string;
  anonymous: true;
  likeCount: number;
}
