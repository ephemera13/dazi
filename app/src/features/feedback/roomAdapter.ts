import { z } from "zod";
import type { Room } from "@/booking/types";
import { feedbackRecordSchema } from "./feedbackSchema";

// 只检查 D 会读取的房间字段，具体状态流转仍由 C 决定。
const text = z.string().trim().min(1);
const details = z.object({
  id: text,
  invite: z.object({ activityLabel: text, timeText: text }),
  buddies: z.array(z.object({ id: text, name: text })),
});

/** 仅允许当前房间的终态，不信任 URL 内的状态或昵称。C 暂无实际完成时间。 */
export function fromRoom(room: Room | null, roomId?: string) {
  if (!room || (roomId !== undefined && room.id !== roomId)) return [];
  const { state } = room;
  if (state !== "completed" && state !== "cancelled" && state !== "no_show") return [];
  const { id, buddies, invite } = details.parse(room);
  return [
    feedbackRecordSchema.parse({
      id,
      roomId: id,
      status: state,
      activityType: invite.activityLabel,
      partnerName: buddies.map((b) => b.name).join("、") || "暂无搭子",
      scheduledFor: invite.timeText,
      tags: [],
      comment: "",
    }),
  ];
}
