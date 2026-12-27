import {
  ALLOWED_EVENTS,
  canHandle,
  createRoom,
  transition,
} from "@/booking/machine";
import type { Buddy, Invite, PartnerConstraints } from "@/booking/types";

const invite: Invite = {
  activityCode: "walk",
  activityLabel: "散步",
  timeText: "今晚七点",
  place: "操场",
  durationMinutes: 30,
  intensity: "low",
};

const constraints: PartnerConstraints = {
  maxIntensity: "low",
  suitableActivities: ["walk"],
  avoidActivities: ["run", "light_strength"],
  safetyTriggered: false,
  energyLevel: "recovery_first",
};

const buddy: Buddy = {
  id: "c1",
  name: "陈晓雨",
  pronoun: "她",
  dept: "计算机学院 · 大二",
  activities: ["walk"],
  maxIntensity: "low",
  slots: ["evening"],
  keepRate: 96,
  matchRate: 100,
  reasons: [{ conclusion: "项目一致", detail: "最近也在练散步" }],
};

function newRoom() {
  return createRoom("room-1", invite, constraints);
}

describe("约练房间状态机", () => {
  it("新建房间从匹配中开始，并带上搭子限制条件", () => {
    const room = newRoom();
    expect(room.state).toBe("matching");
    expect(room.buddies).toEqual([]);
    expect(room.constraints).toEqual(constraints);
  });

  it("匹配到搭子后进入待签到", () => {
    const room = transition(newRoom(), { type: "match", buddies: [buddy] });
    expect(room.state).toBe("matched");
    expect(room.buddies).toHaveLength(1);
  });

  it("主流程：签到后可以完成", () => {
    const matched = transition(newRoom(), { type: "match", buddies: [buddy] });
    const checkedIn = transition(matched, { type: "check_in" });
    expect(checkedIn.state).toBe("checked_in");
    expect(transition(checkedIn, { type: "complete" }).state).toBe("completed");
  });

  it("待签到和匹配中都可以取消", () => {
    expect(transition(newRoom(), { type: "cancel" }).state).toBe("cancelled");
    const matched = transition(newRoom(), { type: "match", buddies: [buddy] });
    expect(transition(matched, { type: "cancel" }).state).toBe("cancelled");
  });

  it("到了约定时间没人签到记为未履约", () => {
    const matched = transition(newRoom(), { type: "match", buddies: [buddy] });
    expect(transition(matched, { type: "timeout" }).state).toBe("no_show");
  });

  it("已取消的房间不能签到", () => {
    const cancelled = transition(newRoom(), { type: "cancel" });
    expect(canHandle(cancelled, { type: "check_in" })).toBe(false);
    expect(() => transition(cancelled, { type: "check_in" })).toThrow();
  });

  it("已完成的房间不能再做任何操作", () => {
    expect(ALLOWED_EVENTS.completed).toEqual([]);
    expect(canHandle({ ...newRoom(), state: "completed" }, { type: "cancel" })).toBe(false);
  });

  it("没有搭子时不能进入房间", () => {
    expect(() => transition(newRoom(), { type: "match", buddies: [] })).toThrow();
  });

  it("状态变化不会修改原来的房间", () => {
    const room = newRoom();
    transition(room, { type: "cancel" });
    expect(room.state).toBe("matching");
  });

  it("每个动作都会在房间里记下实际发生的时间", () => {
    const at = (minute: number) => new Date(`2026-12-27T19:${String(minute).padStart(2, "0")}:00+08:00`);
    const matched = transition(newRoom(), { type: "match", buddies: [buddy] }, at(0));
    expect(matched.matchedAt).toBe(at(0).toISOString());
    expect(matched.completedAt).toBeNull();

    const checkedIn = transition(matched, { type: "check_in" }, at(5));
    expect(checkedIn.checkedInAt).toBe(at(5).toISOString());

    const completed = transition(checkedIn, { type: "complete" }, at(35));
    expect(completed.completedAt).toBe(at(35).toISOString());
    expect(completed.cancelledAt).toBeNull();

    const cancelled = transition(newRoom(), { type: "cancel" }, at(1));
    expect(cancelled.cancelledAt).toBe(at(1).toISOString());

    const noShow = transition(matched, { type: "timeout" }, at(31));
    expect(noShow.noShowAt).toBe(at(31).toISOString());
  });

  it("不传时间时记为当前时间", () => {
    const before = Date.now();
    const room = transition(newRoom(), { type: "cancel" });
    const recorded = new Date(room.cancelledAt ?? "").getTime();
    expect(recorded).toBeGreaterThanOrEqual(before);
    expect(recorded).toBeLessThanOrEqual(Date.now());
  });
});
