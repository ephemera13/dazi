/** 运动强度：全站统一用 B 数据契约 2.5 节的三个取值 */
export type Intensity = "low" | "moderate" | "high";

export const INTENSITY_LABELS: Record<Intensity, string> = {
  low: "低强度",
  moderate: "中强度",
  high: "高强度",
};

/** 强度从低到高的顺序，用来比较“有没有超过上限” */
const INTENSITY_RANK: Record<Intensity, number> = {
  low: 0,
  moderate: 1,
  high: 2,
};

export function intensityRank(intensity: Intensity): number {
  return INTENSITY_RANK[intensity];
}

/** 运动类型代码：与 B 的 activity_code 一致，逻辑判断只用代码 */
export type ActivityCode =
  | "walk"
  | "run"
  | "stretch"
  | "mobility"
  | "light_strength"
  | "breathing";

export const ACTIVITY_LABELS: Record<ActivityCode, string> = {
  walk: "散步",
  run: "跑步",
  stretch: "拉伸",
  mobility: "活动度",
  light_strength: "力量",
  breathing: "呼吸",
};

export const ACTIVITY_OPTIONS: readonly { code: ActivityCode; label: string }[] = [
  { code: "walk", label: ACTIVITY_LABELS.walk },
  { code: "stretch", label: ACTIVITY_LABELS.stretch },
  { code: "mobility", label: ACTIVITY_LABELS.mobility },
  { code: "breathing", label: ACTIVITY_LABELS.breathing },
  { code: "light_strength", label: ACTIVITY_LABELS.light_strength },
  { code: "run", label: ACTIVITY_LABELS.run },
];

/** 用户今天的状态档位，来自 B 的 Level 枚举 */
export type EnergyLevel =
  | "recovery_first"
  | "light_activity"
  | "stable"
  | "energetic";

/**
 * 对搭子的限制条件。
 * 对应 B 接口 /api/v1/chat/parse 返回的 partner_constraints，字段名在这里转成 camelCase。
 */
export type PartnerConstraints = {
  /** 这次运动最高能到什么强度 */
  maxIntensity: Intensity;
  /** 适合的运动类型代码 */
  suitableActivities: ActivityCode[];
  /** 要避开的运动类型代码 */
  avoidActivities: ActivityCode[];
  /** 是否触发了安全提醒；为 true 时不再匹配搭子 */
  safetyTriggered: boolean;
  /** 用户当前的状态档位 */
  energyLevel: EnergyLevel;
};

/** 安全提醒的类别：身体不适、伤痛、情绪危机；没有触发时为 none */
export type SafetyCategory =
  | "none"
  | "physical_symptom"
  | "injury_pain"
  | "emotional_crisis";

/** 安全检查结果，来自 B 的 safety 字段 */
export type SafetyResult = {
  triggered: boolean;
  level: "none" | "stop_and_seek_help";
  category: SafetyCategory;
  message: string | null;
  allowExerciseRecommendation: boolean;
};

/** 用户这句话想做什么，来自 B 的 intent 枚举 */
export type Intent =
  | "query_state"
  | "request_micro_action"
  | "find_partner"
  | "log_feeling"
  | "safety_concern"
  | "unknown";

/** 解析接口返回的整体结果 */
export type ParseOutcome = {
  /** 结果来自 B 的接口，还是本地规则兜底 */
  source: "server" | "local";
  intent: Intent;
  /** 解析出的约练信息，没识别出来的字段是 null */
  draft: InviteDraft;
  /** 还缺哪些信息 */
  missingSlots: string[];
  /** 是否需要追问 */
  needsClarification: boolean;
  /** 追问文案 */
  clarificationQuestion: string | null;
  /** 对搭子的限制条件，只有想找搭子时才有 */
  constraints: PartnerConstraints | null;
  /** 安全检查结果 */
  safety: SafetyResult | null;
};

/**
 * 可以发起约练的信息：除了时长以外的字段都已填好。
 * 时长没说时按默认值处理。
 */
export type ReadyInvite = {
  activityCode: ActivityCode;
  activityLabel: string;
  timeText: string;
  place: string;
  durationMinutes: number | null;
  intensity: Intensity;
};

/** 约练信息：从用户的话里解析出来 */
export type Invite = {
  /** 运动类型代码 */
  activityCode: ActivityCode;
  /** 运动的中文名，展示用 */
  activityLabel: string;
  /** 原文里的时间，比如「今晚 7 点」 */
  timeText: string;
  /** 约定地点 */
  place: string;
  /** 时长（分钟） */
  durationMinutes: number;
  intensity: Intensity;
};

/** 还没填完整的约练信息：没识别出来的字段是 null */
export type InviteDraft = {
  [K in keyof Invite]: Invite[K] | null;
};

/** 匹配理由：标题加一句解释，页面用公共的 ExplanationList 展示 */
export type Reason = {
  conclusion: string;
  detail: string;
};

/** 一位候选搭子 */
export type Candidate = {
  id: string;
  name: string;
  pronoun: "她" | "他";
  dept: string;
  /** 常做的运动类型代码 */
  activities: ActivityCode[];
  /** 今天适合的最高强度 */
  maxIntensity: Intensity;
  /** 有空的时间段 */
  slots: Slot[];
  /** 近 30 天的履约率（%） */
  keepRate: number;
};

/** 一天里的时间段，用来判断搭子有没有空 */
export type Slot = "morning" | "afternoon" | "evening" | "weekend";

/** 匹配完成的搭子：候选搭子加上匹配度和理由 */
export type Buddy = Candidate & {
  /** 匹配度，0 到 100 */
  matchRate: number;
  reasons: Reason[];
};

/** 约练房间的状态：房间在整个流程中只会处于其中一种 */
export type RoomState =
  | "matching" // 匹配中：正在寻找合适的搭子
  | "matched" // 待签到：已匹配到搭子，进入房间
  | "checked_in" // 已签到
  | "completed" // 已完成：运动结束
  | "cancelled" // 已取消
  | "no_show"; // 未履约：到了约定时间仍没人签到

/** 状态的中文名，页面上显示用 */
export const STATE_LABELS: Record<RoomState, string> = {
  matching: "匹配中",
  matched: "待签到",
  checked_in: "已签到",
  completed: "已完成",
  cancelled: "已取消",
  no_show: "未履约",
};

/** 用户或系统可以触发的动作 */
export type RoomEvent =
  | { type: "match"; buddies: Buddy[] } // 匹配到搭子
  | { type: "check_in" } // 签到
  | { type: "complete" } // 完成运动
  | { type: "cancel" } // 取消约练
  | { type: "timeout" }; // 到了约定时间（由系统触发）

/** 动作的中文名，页面上显示用 */
export const EVENT_LABELS: Record<RoomEvent["type"], string> = {
  match: "匹配搭子",
  check_in: "签到",
  complete: "完成运动",
  cancel: "取消约练",
  timeout: "超时",
};

/** 一个约练房间 */
export type Room = {
  id: string;
  invite: Invite;
  state: RoomState;
  /** 匹配到的搭子 */
  buddies: Buddy[];
  /** 这次约练的搭子限制条件，取自解析结果 */
  constraints: PartnerConstraints | null;
  /** 匹配成功、进入房间的时间（ISO 格式），还没匹配到搭子时是 null */
  matchedAt: string | null;
  /** 签到时间（ISO 格式），还没签到时是 null */
  checkedInAt: string | null;
  /** 实际完成运动的时间（ISO 格式），没完成时是 null */
  completedAt: string | null;
  /** 取消约练的时间（ISO 格式），没取消时是 null */
  cancelledAt: string | null;
  /** 因超时记为未履约的时间（ISO 格式），没有超时时是 null */
  noShowAt: string | null;
};
