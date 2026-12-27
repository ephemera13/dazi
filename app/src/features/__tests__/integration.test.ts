import { ApiError, apiRequest } from "@/lib/api-client";
import { DEMO_USER_ID } from "@/lib/state-api";
import { createRoom, transition } from "@/booking/machine";
import { fromRoom } from "../feedback/roomAdapter";
import { sendRoomFeedback } from "../feedback/feedbackApi";
import { getWeeklyReport, getStateHistory } from "../weekly/weeklyApi";

jest.mock("@/lib/api-client", () => ({
  ...jest.requireActual("@/lib/api-client"),
  apiRequest: jest.fn(),
}));
const http = jest.mocked(apiRequest);
const room = createRoom(
  "room-integration",
  {
    activityCode: "walk",
    activityLabel: "散步",
    timeText: "今晚七点",
    place: "操场",
    durationMinutes: 20,
    intensity: "low",
  },
  null,
);
const matched = transition(room, {
  type: "match",
  buddies: [
    {
      id: "demo",
      name: "小禾",
      pronoun: "她",
      dept: "模拟院系",
      activities: ["walk"],
      maxIntensity: "low",
      slots: ["evening"],
      keepRate: 90,
      matchRate: 95,
      reasons: [],
    },
  ],
});
const completed = transition(transition(matched, { type: "check_in" }), {
  type: "complete",
});
const record = fromRoom(completed)[0]!;
const payload = {
  id: room.id,
  rating: 5,
  comment: "",
  tags: [],
  perceivedIntensity: 2,
  willingToRepeat: true,
};
const meta = {
  source: "mock",
  version: "v1.1",
  algorithm_version: "state-v1",
  generated_at: "2026-12-27T12:00:00+08:00",
};

/** 保留 A 的信封解析逻辑，单独替换网络。 */
function respond(data: unknown) {
  http.mockImplementationOnce(async (_path, { schema }) => schema.parse({ data, meta }));
}
beforeEach(() => http.mockReset());

it("C 只有终态可进入，未知房间不借用当前记录", () => {
  expect(fromRoom(room)).toEqual([]);
  expect(fromRoom(matched)).toEqual([]);
  expect(fromRoom(completed, "other")).toEqual([]);
  expect(fromRoom(transition(matched, { type: "cancel" }))[0]?.status).toBe("cancelled");
  expect(fromRoom(transition(matched, { type: "timeout" }))[0]?.status).toBe("no_show");
  expect(record).toMatchObject({
    roomId: room.id,
    status: "completed",
    partnerName: "小禾",
    scheduledFor: "今晚七点",
  });
  expect(record.completedAt).toBeUndefined();
});
it("评分和主观强度分别提交，保留调整文案", async () => {
  respond({
    accepted: true,
    session_id: room.id,
    adjustment: {
      applied: true,
      duration_scale: 1.2,
      intensity_downgrade: false,
      prefer_recovery: false,
      message: "下次增加 20%",
    },
  });
  const result = await sendRoomFeedback(record, payload);
  expect(http).toHaveBeenCalledWith(
    "/api/v1/feedback",
    expect.objectContaining({
      method: "POST",
      body: {
        user_id: DEMO_USER_ID,
        session_id: room.id,
        rating: 5,
        perceived_intensity: 2,
        willing_to_repeat: true,
        fatigue_after: null,
        completed: true,
        skip_reason: null,
        tags: [],
        comment: null,
      },
    }),
  );
  expect(result.message).toBe("下次增加 20%");
  expect(result.record.rating).toBe(5);
});
it("409 不伪造原评分，取消房间禁止请求", async () => {
  http.mockRejectedValueOnce(new ApiError("重复", 409));
  const result = await sendRoomFeedback(record, payload);
  expect(result.duplicate).toBe(true);
  expect(result.record.rating).toBeUndefined();
  await expect(
    sendRoomFeedback(fromRoom(transition(matched, { type: "cancel" }))[0]!, payload),
  ).rejects.toThrow("不可评分");
  expect(http).toHaveBeenCalledTimes(1);
});
it("B 聚合按原值显示，历史按原日期读取，缺字段不回退样本", async () => {
  respond({
    user_id: DEMO_USER_ID,
    week_start: "2026-12-21",
    week_end: "2026-12-27",
    completed_count: 3,
    total_minutes: 60,
    total_distance_km: 4.5,
    streak_days: 1,
    average_intensity: 2.3,
    daily_minutes: [30, 0, 30, 0, 0, 0, 0],
    recommendation: "保持节奏",
  });
  const week = await getWeeklyReport();
  expect(week.completedCount).toBe(3);
  expect(week.dailyMinutes[2]).toEqual({ date: "周三", minutes: 30 });
  expect(week.totalDistance).toBe(4.5);
  respond([
    {
      date: "2026-12-20",
      energy_score: 45,
      level: "light_activity",
      sleep_hours: 7,
      steps: 3200,
    },
  ]);
  expect((await getStateHistory())[0]?.date).toBe("2026-12-20");
  expect(http.mock.calls.map(([path]) => path)).toEqual([
    "/api/v1/reports/weekly?user_id=" + DEMO_USER_ID,
    "/api/v1/state/history?user_id=" + DEMO_USER_ID + "&days=7",
  ]);
  respond({});
  await expect(getWeeklyReport()).rejects.toThrow("数据缺少字段");
});

it("缺少有效运动名称时拦截异常房间，避免提交错误反馈", () => {
  expect(() =>
    fromRoom({ ...completed, invite: { ...completed.invite, activityLabel: "" } }),
  ).toThrow();
});
