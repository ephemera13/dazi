import { parseTime } from "./local-parse";
import {
  ACTIVITY_LABELS,
  INTENSITY_LABELS,
  intensityRank,
  type ActivityCode,
  type Buddy,
  type Candidate,
  type Intensity,
  type Invite,
  type PartnerConstraints,
  type Reason,
  type Slot,
} from "./types";

/**
 * 搭子匹配：用可解释的规则给候选搭子打分，每条理由都能说出来。
 * 候选搭子数据和评分口径由 C 负责；筛选条件来自 B 返回的 partner_constraints。
 */

/** 模拟的候选搭子：首版不采集真实数据，这里全是虚构人物 */
export const CANDIDATES: Candidate[] = [
  { id: "c1", name: "陈晓雨", pronoun: "她", dept: "计算机学院 · 大二", activities: ["walk", "stretch", "mobility"], maxIntensity: "low", slots: ["evening", "weekend"], keepRate: 96 },
  { id: "c2", name: "周可", pronoun: "他", dept: "外国语学院 · 大三", activities: ["light_strength", "breathing", "mobility"], maxIntensity: "moderate", slots: ["evening", "afternoon"], keepRate: 98 },
  { id: "c3", name: "赵一鸣", pronoun: "他", dept: "体育学院 · 大二", activities: ["run", "light_strength"], maxIntensity: "high", slots: ["morning", "evening"], keepRate: 93 },
  { id: "c4", name: "王梓萱", pronoun: "她", dept: "经济管理学院 · 大一", activities: ["stretch", "mobility", "breathing"], maxIntensity: "low", slots: ["afternoon", "weekend"], keepRate: 90 },
  { id: "c5", name: "林知夏", pronoun: "她", dept: "新闻传播学院 · 大三", activities: ["walk", "stretch"], maxIntensity: "low", slots: ["evening"], keepRate: 95 },
  { id: "c6", name: "孙悦", pronoun: "他", dept: "机械工程学院 · 大三", activities: ["light_strength", "run", "breathing"], maxIntensity: "moderate", slots: ["evening", "weekend"], keepRate: 97 },
  { id: "c7", name: "许辰阳", pronoun: "他", dept: "数学学院 · 研一", activities: ["run", "light_strength", "mobility"], maxIntensity: "high", slots: ["morning", "afternoon"], keepRate: 91 },
  { id: "c8", name: "何嘉树", pronoun: "他", dept: "自动化学院 · 大二", activities: ["run", "light_strength"], maxIntensity: "high", slots: ["evening", "afternoon"], keepRate: 88 },
];

/** 匹配页最多展示的候选人数 */
export const MAX_SHOWN = 4;

/** 一次最多邀请的搭子人数 */
export const MAX_INVITE = 2;

const SLOT_PHRASES: Record<Slot, string> = {
  morning: "早上也有空",
  afternoon: "下午下课后有空",
  evening: "这个时间段也有空",
  weekend: "周末也在学校",
};

const INTENSITY_DETAILS: Record<Intensity, string> = {
  low: "今天都适合轻松的节奏，不用互相赶进度",
  moderate: "今天都想出点汗，练完刚刚好",
  high: "都想认真练一场，可以互相带一带",
};

/** 这次约练的运动是否在需要避开的名单里 */
export function isActivityBlocked(
  activityCode: ActivityCode,
  constraints: PartnerConstraints | null,
): boolean {
  return Boolean(constraints?.avoidActivities.includes(activityCode));
}

/** 被限制时给用户看的替代运动：优先用 B 给出的适合项目 */
export function suggestedActivities(
  constraints: PartnerConstraints,
): ActivityCode[] {
  const preferred = constraints.suitableActivities.filter(
    (code) => !constraints.avoidActivities.includes(code),
  );
  if (preferred.length > 0) return preferred;
  return (["walk", "stretch"] as ActivityCode[]).filter(
    (code) => !constraints.avoidActivities.includes(code),
  );
}

/**
 * 给一位候选搭子打分。需要同时满足两个条件才有资格被推荐：
 * 项目一致，并且今天适合的最高强度不超过 B 给出的上限。
 * 得分来自三个方面：项目 45 分、强度 25 分、时间 20 分，再加履约率加分。
 */
export function scoreCandidate(
  candidate: Candidate,
  invite: Invite,
  constraints: PartnerConstraints | null,
): Buddy | null {
  if (!candidate.activities.includes(invite.activityCode)) return null;
  if (
    constraints &&
    intensityRank(candidate.maxIntensity) > intensityRank(constraints.maxIntensity)
  ) {
    return null;
  }

  const reasons: Reason[] = [];
  let score = 45;
  reasons.push({
    conclusion: "项目一致",
    detail: `${candidate.name}最近也在练${ACTIVITY_LABELS[invite.activityCode]}`,
  });

  if (candidate.maxIntensity === invite.intensity) {
    score += 25;
    reasons.push({
      conclusion: "节奏相近",
      detail: `你们今天的强度都是「${INTENSITY_LABELS[invite.intensity]}」，${INTENSITY_DETAILS[invite.intensity]}`,
    });
  } else if (constraints) {
    score += 12;
    reasons.push({
      conclusion: "强度在今天适合的范围内",
      detail: `${candidate.name}今天适合「${INTENSITY_LABELS[candidate.maxIntensity]}」，不会超过你今天的上限`,
    });
  }

  const time = parseTime(invite.timeText);
  if (time && candidate.slots.includes(time.slot)) {
    score += 20;
    reasons.push({
      conclusion: "时间吻合",
      detail: `${candidate.pronoun}${SLOT_PHRASES[time.slot]}，不用改时间`,
    });
  }

  if (candidate.keepRate >= 95) score += 10;
  else if (candidate.keepRate >= 90) score += 5;
  reasons.push({
    conclusion: "履约可靠",
    detail: `近 30 天履约率 ${candidate.keepRate}%，说到做到`,
  });

  return { ...candidate, matchRate: Math.min(score, 100), reasons };
}

/** 匹配搭子：按匹配度从高到低排列，最多展示 MAX_SHOWN 位 */
export function matchCandidates(
  invite: Invite,
  constraints: PartnerConstraints | null,
  pool: Candidate[] = CANDIDATES,
): Buddy[] {
  return pool
    .map((candidate) => scoreCandidate(candidate, invite, constraints))
    .filter((buddy): buddy is Buddy => buddy !== null)
    .sort((a, b) => b.matchRate - a.matchRate)
    .slice(0, MAX_SHOWN);
}
