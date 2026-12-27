import type { FeedbackRecord } from "./feedbackTypes";
export const feedbackRecords: FeedbackRecord[] = [
  {
    id: "fb-pending",
    roomId: "room-101",
    partnerName: "小禾",
    activityType: "校园慢跑",
    completedAt: "2026-12-25T18:30:00+08:00",
    status: "completed",
    tags: [],
    comment: "",
  },
  {
    id: "fb-done",
    roomId: "room-100",
    partnerName: "阿蓝",
    activityType: "操场散步",
    completedAt: "2026-12-23T17:00:00+08:00",
    status: "completed",
    rating: 5,
    tags: ["节奏合适", "交流轻松"],
    comment: "很舒服的一次运动。",
    submittedAt: "2026-12-23T18:10:00+08:00",
  },
  {
    id: "fb-cancelled",
    roomId: "room-099",
    partnerName: "小麦",
    activityType: "羽毛球",
    scheduledFor: "2026-12-22 19:00",
    status: "cancelled",
    tags: [],
    comment: "",
  },
  {
    id: "fb-missed",
    roomId: "room-098",
    partnerName: "小树",
    activityType: "健走",
    scheduledFor: "2026-12-21 08:00",
    status: "no_show",
    tags: [],
    comment: "",
  },
];
// 真实用户 ID 应从 C 的房间成员关系获取，不能使用昵称。
export const partnerIds: Record<string, string> = {
  "room-101": "p1",
  "room-100": "p2",
  "room-099": "p3",
  "room-098": "p4",
};
