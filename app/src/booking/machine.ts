import { EVENT_LABELS, STATE_LABELS, type Invite, type PartnerConstraints, type Room, type RoomEvent, type RoomState } from "./types";

/**
 * 约练房间的履约状态机。
 *
 *   matching ──match──▶ matched ──check_in──▶ checked_in ──complete──▶ completed
 *      │                  │
 *      └─────cancel───────┴────cancel──────▶ cancelled
 *                         │
 *                         └────timeout──────▶ no_show
 */

/** 每个状态下允许执行哪些动作。状态机最重要的规则都在这张表里 */
export const ALLOWED_EVENTS: Record<RoomState, RoomEvent["type"][]> = {
  matching: ["match", "cancel"],
  matched: ["check_in", "cancel", "timeout"],
  checked_in: ["complete"],
  completed: [],
  cancelled: [],
  no_show: [],
};

/** 新建一个约练房间，初始状态是「匹配中」 */
export function createRoom(
  id: string,
  invite: Invite,
  constraints: PartnerConstraints | null,
): Room {
  return { id, invite, state: "matching", buddies: [], constraints };
}

/** 判断房间在当前状态下能不能执行某个动作 */
export function canHandle(room: Room, event: RoomEvent): boolean {
  return ALLOWED_EVENTS[room.state].includes(event.type);
}

/**
 * 状态机的核心：给房间一个动作，返回动作之后的新房间。
 * 原来的房间不会被修改，如果动作不被允许，会抛出错误。
 */
export function transition(room: Room, event: RoomEvent): Room {
  if (!canHandle(room, event)) {
    throw new Error(
      `「${STATE_LABELS[room.state]}」状态下不能「${EVENT_LABELS[event.type]}」`,
    );
  }

  switch (event.type) {
    case "match":
      if (event.buddies.length === 0) {
        throw new Error("进入约练房间至少需要一位搭子");
      }
      return { ...room, state: "matched", buddies: event.buddies };
    case "check_in":
      return { ...room, state: "checked_in" };
    case "complete":
      return { ...room, state: "completed" };
    case "cancel":
      return { ...room, state: "cancelled" };
    case "timeout":
      return { ...room, state: "no_show" };
  }
}
