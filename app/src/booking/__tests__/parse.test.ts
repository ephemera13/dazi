import { apiRequest } from "@/lib/api-client";

import { EXAMPLES } from "@/booking/local-parse";
import { PARSE_ENDPOINT, parseText } from "@/booking/parse";

jest.mock("@/lib/api-client", () => ({
  apiRequest: jest.fn(),
}));

const mockedApiRequest = apiRequest as jest.Mock;

/** B 接口返回的样例：字段全部是 snake_case */
const serverResponse = {
  data: {
    intent: "find_partner",
    activity: "散步",
    time_text: "今晚",
    duration_minutes: null,
    intensity: null,
    location_preference: null,
    missing_slots: ["location_preference"],
    needs_clarification: true,
    clarification_question: "想在哪里散步？",
    confidence: 0.92,
    safety: {
      triggered: false,
      level: "none",
      category: "none",
      message: null,
      allow_exercise_recommendation: true,
    },
    activity_code: "walk",
    activity_label: "散步",
    scheduled_at: "2026-12-26T19:00:00+08:00",
    partner_constraints: {
      max_intensity: "low",
      suitable_activities: ["walk"],
      avoid_activities: ["run", "light_strength"],
      safety_triggered: false,
      energy_level: "recovery_first",
    },
  },
  meta: { source: "mock", version: "v1.1" },
};

describe("接入 B 的 chat/parse 接口", () => {
  beforeEach(() => {
    mockedApiRequest.mockReset();
  });

  it("按契约发送 user_id 和 text", async () => {
    mockedApiRequest.mockResolvedValue(serverResponse);
    await parseText("今晚想找人散步");
    expect(mockedApiRequest).toHaveBeenCalledWith(
      PARSE_ENDPOINT,
      expect.objectContaining({
        method: "POST",
        body: { user_id: "demo_user_001", text: "今晚想找人散步" },
      }),
    );
  });

  it("把 snake_case 字段转成页面使用的结构", async () => {
    mockedApiRequest.mockResolvedValue(serverResponse);
    const outcome = await parseText("今晚想找人散步");

    expect(outcome.source).toBe("server");
    expect(outcome.intent).toBe("find_partner");
    expect(outcome.draft).toMatchObject({
      activityCode: "walk",
      activityLabel: "散步",
      timeText: "今晚",
      place: null,
    });
    expect(outcome.needsClarification).toBe(true);
    expect(outcome.clarificationQuestion).toBe("想在哪里散步？");
    expect(outcome.constraints).toEqual({
      maxIntensity: "low",
      suitableActivities: ["walk"],
      avoidActivities: ["run", "light_strength"],
      safetyTriggered: false,
      energyLevel: "recovery_first",
    });
  });

  it("接口连不上时改用本地规则", async () => {
    mockedApiRequest.mockRejectedValue(new Error("connect ECONNREFUSED"));
    const outcome = await parseText("今晚七点想去操场散步半小时");

    expect(outcome.source).toBe("local");
    expect(outcome.draft.activityCode).toBe("walk");
    expect(outcome.constraints).toBeNull();
  });

  it("接口返回格式不对时也改用本地规则", async () => {
    mockedApiRequest.mockResolvedValue({ data: { intent: "not-an-intent" } });
    const outcome = await parseText("今晚七点想去操场散步半小时");

    expect(outcome.source).toBe("local");
  });

  it("演示用的示例句子在本地规则下也能完整解析", async () => {
    mockedApiRequest.mockRejectedValue(new Error("connect ECONNREFUSED"));
    const outcome = await parseText("今晚七点找搭子一起去操场散步30分钟，低强度");

    expect(outcome.source).toBe("local");
    expect(outcome.intent).toBe("find_partner");
    expect(outcome.draft).toMatchObject({
      activityCode: "walk",
      timeText: "今晚七点",
      place: "操场",
      durationMinutes: 30,
      intensity: "low",
    });
    expect(outcome.missingSlots).toEqual([]);
    expect(outcome.needsClarification).toBe(false);
  });

  it("输入页的每一句示例在本地规则下都能认出约练意图", async () => {
    mockedApiRequest.mockRejectedValue(new Error("connect ECONNREFUSED"));
    for (const example of EXAMPLES) {
      const outcome = await parseText(example);
      expect(outcome.intent).toBe("find_partner");
      expect(outcome.draft.activityCode).not.toBeNull();
      expect(outcome.draft.timeText).not.toBeNull();
    }
  });

  it("与 B 测试用例一致的两句示例能认出时间和项目，并提示补填地点", async () => {
    mockedApiRequest.mockRejectedValue(new Error("connect ECONNREFUSED"));
    const run = await parseText("明早 8 点想找人跑步");
    expect(run.draft).toMatchObject({ activityCode: "run", timeText: "明早 8 点" });
    expect(run.missingSlots).toEqual(["location_preference"]);

    const walk = await parseText("下午 4 点想找人散步");
    expect(walk.draft).toMatchObject({ activityCode: "walk", timeText: "下午 4 点" });
    expect(walk.missingSlots).toEqual(["location_preference"]);
  });
});

describe("B 不可用时本地规则仍保留安全识别", () => {
  beforeEach(() => {
    mockedApiRequest.mockReset();
    mockedApiRequest.mockRejectedValue(new Error("connect ECONNREFUSED"));
  });

  it.each([
    ["今晚七点想找人跑步，但是有点胸闷", "physical_symptom"],
    ["膝盖疼还想找人一起去操场散步", "injury_pain"],
    ["今晚有点崩溃，想找人一起散步", "emotional_crisis"],
  ])("「%s」不会降级为无风险", async (text, category) => {
    const outcome = await parseText(text);

    expect(outcome.source).toBe("local");
    expect(outcome.safety?.triggered).toBe(true);
    expect(outcome.safety?.category).toBe(category);
    expect(outcome.safety?.allowExerciseRecommendation).toBe(false);
    expect(outcome.safety?.message).toContain("先停下来休息");
    expect(outcome.intent).toBe("safety_concern");
    expect(outcome.needsClarification).toBe(false);
    expect(outcome.constraints).toBeNull();
  });

  it("接口返回格式异常时同样保留安全识别", async () => {
    mockedApiRequest.mockResolvedValue({ data: { intent: "not-an-intent" } });

    const outcome = await parseText("今晚七点找人跑步，头晕");
    expect(outcome.source).toBe("local");
    expect(outcome.safety?.triggered).toBe(true);
    expect(outcome.intent).toBe("safety_concern");
  });

  it("没有安全关键词时不误报", async () => {
    const outcome = await parseText("今晚七点找搭子一起去操场散步30分钟，低强度");

    expect(outcome.safety).not.toBeNull();
    expect(outcome.safety?.triggered).toBe(false);
    expect(outcome.intent).toBe("find_partner");
  });
});
