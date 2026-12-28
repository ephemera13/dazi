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

/** 仅允许当前房间的终态，不信任 URL 内的状态或昵称。完成时间只取自 C 的状态机。 */
export function fromRoom(room: Room | null, roomId?: string) {
  if (!room || (roomId !== undefined && room.id !== roomId)) return [];
  const { state } = room;
  if (state !== "completed" && state !== "cancelled" && state !== "no_show") return [];
  const { id, buddies, invite } = details.parse(room);
  const buddyIds = buddies.map((b) => b.id);
  if (
    (state === "completed" && !buddyIds.length) ||
    new Set(buddyIds).size !== buddyIds.length
  ) {
    throw new Error("约练成员信息不完整。");
  }
  return [
    feedbackRecordSchema.parse({
      id,
      roomId: id,
      status: state,
      completedAt: state === "completed" ? (room.completedAt ?? undefined) : undefined,
      buddyIds,
      buddyId: buddies.length === 1 ? buddies[0]?.id : undefined,
      activityType: invite.activityLabel,
      partnerName: buddies.map((b) => b.name).join("、") || "暂无搭子",
      scheduledFor: invite.timeText,
      tags: [],
      comment: "",
    }),
  ];
}
