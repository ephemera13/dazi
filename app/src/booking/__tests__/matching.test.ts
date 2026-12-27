import { isActivityBlocked, matchCandidates, suggestedActivities } from "@/booking/matching";
import { isDraftComplete, parseInviteLocally, parseTime } from "@/booking/local-parse";
import type { Invite, PartnerConstraints } from "@/booking/types";

const invite: Invite = {
  activityCode: "walk",
  activityLabel: "散步",
  timeText: "今晚七点",
  place: "操场",
  durationMinutes: 30,
  intensity: "low",
};

/** 恢复优先的用户：最多低强度，要避开跑步和力量 */
const recovery: PartnerConstraints = {
  maxIntensity: "low",
  suitableActivities: ["walk"],
  avoidActivities: ["run", "light_strength"],
  safetyTriggered: false,
  energyLevel: "recovery_first",
};

function candidatesOf(constraints: PartnerConstraints | null) {
  return matchCandidates(invite, constraints).map((item) => item.name);
}

describe("按 partner_constraints 匹配搭子", () => {
  it("恢复优先时只推荐低强度、项目一致的搭子", () => {
    expect(candidatesOf(recovery)).toEqual(["陈晓雨", "林知夏"]);
  });

  it("强度上限放宽后会出现更高强度的候选", () => {
    const strength: Invite = { ...invite, activityCode: "light_strength", activityLabel: "力量", intensity: "moderate" };
    expect(matchCandidates(strength, recovery)).toHaveLength(0);
    const energetic: PartnerConstraints = {
      ...recovery,
      maxIntensity: "high",
      suitableActivities: ["light_strength"],
    };
    expect(matchCandidates(strength, energetic).length).toBeGreaterThan(0);
  });

  it("匹配度从高到低排列，并且不超过展示上限", () => {
    const list = matchCandidates({ ...invite, activityCode: "run", activityLabel: "跑步", intensity: "high" }, null);
    expect(list.length).toBeLessThanOrEqual(4);
    const rates = list.map((item) => item.matchRate);
    expect(rates).toEqual([...rates].sort((a, b) => b - a));
  });

  it("每位推荐搭子都有匹配理由", () => {
    for (const buddy of matchCandidates(invite, recovery)) {
      expect(buddy.reasons.length).toBeGreaterThanOrEqual(2);
      expect(buddy.matchRate).toBeGreaterThan(0);
      expect(buddy.matchRate).toBeLessThanOrEqual(100);
    }
  });

  it("需要避开的运动会被识别出来", () => {
    expect(isActivityBlocked("run", recovery)).toBe(true);
    expect(isActivityBlocked("walk", recovery)).toBe(false);
    expect(isActivityBlocked("run", null)).toBe(false);
  });

  it("给出可以替换的运动", () => {
    expect(suggestedActivities(recovery)).toEqual(["walk"]);
  });
});

describe("本地规则解析", () => {
  it("认出项目、时间、地点和时长", () => {
    const outcome = parseInviteLocally("今晚七点想去操场散步半小时");
    expect(outcome.intent).toBe("find_partner");
    expect(outcome.draft.activityCode).toBe("walk");
    expect(outcome.draft.timeText).toBe("今晚七点");
    expect(outcome.draft.place).toBe("操场");
    expect(outcome.draft.durationMinutes).toBe(30);
    expect(isDraftComplete(outcome.draft)).toBe(true);
  });

  it("缺少的字段会列出来", () => {
    const outcome = parseInviteLocally("想找人拉伸");
    expect(outcome.needsClarification).toBe(true);
    expect(outcome.missingSlots).toContain("time_text");
    expect(outcome.missingSlots).toContain("location_preference");
    expect(isDraftComplete(outcome.draft)).toBe(false);
  });

  it("本地兜底不生成搭子限制条件", () => {
    expect(parseInviteLocally("今晚七点去操场散步").constraints).toBeNull();
  });

  it("中文数字时间", () => {
    expect(parseTime("明早七点半")?.label).toBe("明早七点半");
    expect(parseTime("18:30")?.hour).toBe(18);
    expect(parseTime("想散散步")?.label ?? null).toBeNull();
  });
});
