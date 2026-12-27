import {
  DEMO_USER_ID,
  evaluateState,
  toStatusPresentation,
  type StateResult,
} from "@/lib/state-api";

const stateData: StateResult = {
  energy_score: 34,
  level: "recovery_first",
  headline: "今天先恢复，别硬练",
  summary: "睡眠偏短，先恢复比加练更重要。",
  evidence: [
    {
      code: "sleep",
      label: "睡眠",
      value: "5.6 小时",
      baseline: "平时 7.4 小时",
      impact: "negative",
      text: "比平时少睡约 1.8 小时",
      value_number: 5.6,
      unit: "小时",
      display_text: "5.6 小时",
    },
  ],
  confidence: "high",
  safety: {
    triggered: false,
    level: "none",
    category: "none",
    message: null,
    allow_exercise_recommendation: true,
  },
  generated_at: "2026-12-27T00:30:00+08:00",
  sub_scores: {
    sleep: 58,
    recovery: 24,
    activity: 13.5,
    subjective: 25,
  },
  display_conclusion: "恢复一下",
  reasons: [
    {
      conclusion: "睡眠偏短",
      detail: "比平时少睡约 1.8 小时",
    },
  ],
  recommended_actions: [
    {
      action_id: "walk_10min",
      title: "慢走 10 分钟",
      type: "walk",
      duration_minutes: 10,
      intensity: "low",
      reason: "久坐已 260 分钟，先动起来比加量更重要",
      suitable_for: ["recovery_first"],
      cautions: ["如头晕胸闷立即停止"],
    },
  ],
};

const stateResponse = {
  data: stateData,
  meta: {
    source: "mock",
    version: "v1.1",
    algorithm_version: "state-v1",
    generated_at: "2026-12-27T00:30:00+08:00",
  },
};

describe("state API", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("evaluates the demo user state through the B API envelope", async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => stateResponse,
    }) as unknown as typeof fetch;

    const result = await evaluateState();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/v1/state/evaluate",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ user_id: DEMO_USER_ID }),
      }),
    );
    expect(result.display_conclusion).toBe("恢复一下");
    expect(result.recommended_actions[0]?.duration_minutes).toBe(10);
  });

  it("maps the B state result to the A status card model", () => {
    const presentation = toStatusPresentation(stateData);

    expect(presentation).toEqual({
      conclusion: "恢复一下",
      reasons: [
        {
          conclusion: "睡眠偏短",
          detail: "比平时少睡约 1.8 小时",
        },
      ],
      microAction: {
        title: "慢走 10 分钟",
        detail: "久坐已 260 分钟，先动起来比加量更重要",
      },
    });
  });

  it("does not invent a micro action when B returns none", () => {
    const presentation = toStatusPresentation({
      ...stateData,
      recommended_actions: [],
    });

    expect(presentation.microAction).toBeNull();
  });
});
