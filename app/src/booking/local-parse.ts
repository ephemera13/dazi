import {
  ACTIVITY_LABELS,
  type ActivityCode,
  type Intensity,
  type InviteDraft,
  type ParseOutcome,
  type ReadyInvite,
  type SafetyCategory,
  type SafetyResult,
  type Slot,
} from "./types";

/**
 * 本地规则解析：B 的解析接口连不上时用来兜底，保证演示不依赖网络。
 * 接口正常时页面不使用这里的代码，结果全部来自 B。
 * 安全识别不能因为换了本地规则就丢失，所以这里保留了与 B 相同的关键词。
 */

/**
 * 安全关键词，与 B 后端 `server/src/server/safety.py` 的三类一一对应。
 * 安全提示语同样沿用 B 的 v1 示例文案，前端不单独拟写。
 */
/** 需要识别的安全类别，不含「没有触发」 */
type TriggeredSafetyCategory = Exclude<SafetyCategory, "none">;

export const SAFETY_TRIGGERS: Record<TriggeredSafetyCategory, readonly string[]> = {
  physical_symptom: [
    "胸痛",
    "胸闷",
    "胸口",
    "头晕",
    "站不稳",
    "呼吸困难",
    "喘不上",
    "心悸",
    "心慌",
  ],
  injury_pain: ["受伤", "扭伤", "拉伤", "骨折", "疼得厉害", "疼痛", "膝盖疼", "腰疼", "脚踝疼"],
  emotional_crisis: ["不想活", "活着没意思", "想死", "撑不下去", "绝望", "崩溃"],
};

const SAFETY_MESSAGE =
  "先停下来休息，不要继续运动。如果症状明显或持续，请及时就医或拨打 120，" +
  "也可以先联系身边可信任的人陪你。";

/** 用与 B 相同的关键词检查一句话，命中时返回安全转介结果 */
export function checkSafetyLocally(text: string): SafetyResult {
  const category = (
    Object.keys(SAFETY_TRIGGERS) as TriggeredSafetyCategory[]
  ).find((item) => SAFETY_TRIGGERS[item].some((keyword) => text.includes(keyword)));

  if (!category) {
    return {
      triggered: false,
      level: "none",
      category: "none",
      message: null,
      allowExerciseRecommendation: true,
    };
  }

  return {
    triggered: true,
    level: "stop_and_seek_help",
    category,
    message: SAFETY_MESSAGE,
    allowExerciseRecommendation: false,
  };
}

const ACTIVITIES: { code: ActivityCode; keywords: string[]; intensity: Intensity }[] = [
  { code: "walk", keywords: ["散步", "走路", "遛弯", "走走", "走一走", "慢走", "快走"], intensity: "low" },
  { code: "stretch", keywords: ["拉伸", "放松一下", "舒展"], intensity: "low" },
  { code: "mobility", keywords: ["瑜伽", "活动度"], intensity: "low" },
  { code: "breathing", keywords: ["呼吸", "冥想"], intensity: "low" },
  { code: "light_strength", keywords: ["力量", "撸铁"], intensity: "moderate" },
  { code: "run", keywords: ["跑步", "慢跑", "夜跑", "晨跑", "跑个步", "跑"], intensity: "high" },
];

const PLACES: { label: string; keywords: string[] }[] = [
  { label: "操场", keywords: ["操场", "田径场", "跑道"] },
  { label: "体育馆", keywords: ["体育馆", "球馆", "场馆"] },
  { label: "健身房", keywords: ["健身房", "器械区"] },
  { label: "校门口", keywords: ["校门口", "西门", "东门", "南门", "北门"] },
  { label: "图书馆", keywords: ["图书馆"] },
  { label: "食堂", keywords: ["食堂"] },
];

// 时间词按「长的在前」排列，保证「今天晚上」不会被拆成「今天」
const DAY_WORDS = [
  "今天晚上",
  "今天早上",
  "今天下午",
  "明天早上",
  "明天下午",
  "明天晚上",
  "后天早上",
  "后天下午",
  "后天晚上",
  "这个周末",
  "下周末",
  "今晚",
  "今早",
  "明晚",
  "明早",
  "今天",
  "明天",
  "后天",
  "周六",
  "周日",
  "周末",
];

const PERIOD_WORDS = ["早上", "早晨", "清晨", "上午", "中午", "下午", "傍晚", "晚上"];

const DIGITS: Record<string, number> = {
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

/** 把中文数字（七、十八、二十三）转成阿拉伯数字 */
export function cnToNumber(text: string): number | null {
  if (/^\d+$/.test(text)) return Number(text);
  if (!text.includes("十")) return DIGITS[text] ?? null;

  const toDigit = (char: string | undefined): number | null =>
    char !== undefined ? (DIGITS[char] ?? null) : null;

  // 「十八」或「二十」
  if (text.length === 2) {
    return text[0] === "十" ? 10 + (toDigit(text[1]) ?? 0) : (toDigit(text[0]) ?? 0) * 10;
  }
  // 「二十三」这种
  const tens = toDigit(text[0]);
  const ones = toDigit(text[2]);
  if (tens === null || ones === null) return null;
  return tens * 10 + ones;
}

function numberToCn(value: number): string {
  const names = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  if (value < 10) return names[value] ?? "";
  if (value === 10) return "十";
  if (value < 20) return `十${names[value - 10] ?? ""}`;
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return `${names[tens] ?? ""}十${ones ? names[ones] : ""}`;
}

/** 解析结果里关于时间的信息 */
export type ParsedTime = {
  /** 显示用的时间，比如「今晚七点」 */
  label: string;
  /** 用于匹配搭子的时间段 */
  slot: Slot;
  hour: number | null;
};

function slotOf(day: string | undefined, period: string | undefined, hour: number | null): Slot {
  if (day && /周末|周六|周日/.test(day)) return "weekend";
  if (day && /早/.test(day)) return "morning";
  if (period && /早|清晨|上午/.test(period)) return "morning";
  if (day && /下午/.test(day)) return "afternoon";
  if (period && /中午|下午|傍晚/.test(period)) return "afternoon";
  if (day && /晚/.test(day)) return "evening";
  if (period && /晚/.test(period)) return "evening";
  if (hour !== null) {
    if (hour < 11 || hour === 0) return "morning";
    if (hour < 18) return "afternoon";
  }
  return "evening";
}

function periodFromHour(hour: number): string {
  if (hour >= 18 || hour < 6) return "晚上";
  if (hour < 11) return "早上";
  if (hour < 13) return "中午";
  return "下午";
}

/** 从一句话里找出时间，找不到返回 null */
export function parseTime(text: string): ParsedTime | null {
  const day = DAY_WORDS.find((word) => text.includes(word));
  const period = PERIOD_WORDS.find((word) => text.includes(word));

  let hour: number | null = null;
  let half = false;

  const clock = text.match(/(\d{1,2})[:：](\d{2})/);
  const cnHour = text.match(/([一二两三四五六七八九十]{1,3})\s*点\s*(半)?/);
  const digitHour = text.match(/(\d{1,2})\s*点\s*(半)?/);

  if (clock) {
    hour = Number(clock[1]) % 24;
    half = clock[2] === "30";
  } else if (cnHour) {
    hour = cnToNumber(cnHour[1] ?? "");
    half = Boolean(cnHour[2]);
  } else if (digitHour) {
    hour = Number(digitHour[1]) % 24;
    half = Boolean(digitHour[2]);
  }

  if (!day && !period && hour === null) return null;

  // 只说了「今天」「明天」却没说几点、也没说早晚，不算有时间
  const bareDay = Boolean(day && /^(今天|明天|后天)$/.test(day));
  if (bareDay && hour === null && !period) return null;

  // 「今天晚上」本身已带时间段，就不再重复写「晚上」
  const dayHasPeriod = Boolean(day && /早|晚|晨|午/.test(day));
  let usedPeriod = period && !dayHasPeriod ? period : undefined;
  if (hour !== null && !usedPeriod && !dayHasPeriod) {
    usedPeriod = periodFromHour(hour);
  }

  // 和 B 的做法一致：用户用阿拉伯数字写的「8 点」保留原写法，不转成「八点」
  const digitOriginal =
    digitHour && !clock && !cnHour
      ? // 数字前面如果原文有空格（如「明早 8 点」），一并保留
        `${/\s$/.test(text.slice(0, digitHour.index ?? 0)) ? " " : ""}${digitHour[0]}`
      : null;
  const hourText =
    hour === null
      ? ""
      : (digitOriginal ?? `${numberToCn(hour === 0 ? 24 : hour)}点${half ? "半" : ""}`);

  const label = (day ?? "") + (usedPeriod ?? "") + hourText;
  const normalizedHour = hour === 0 ? 24 : hour;

  return { label, hour: normalizedHour, slot: slotOf(day, usedPeriod ?? period, normalizedHour) };
}

function findActivity(text: string) {
  return ACTIVITIES.find((item) => item.keywords.some((keyword) => text.includes(keyword)));
}

function findPlace(text: string) {
  return PLACES.find((item) => item.keywords.some((keyword) => text.includes(keyword)));
}

/** 用户明确说了时长时采用，比如「20 分钟」「半小时」 */
function findDuration(text: string): number | null {
  const halfHour = text.match(/半(?:个)?小时/);
  if (halfHour) return 30;

  const hours = text.match(/(\d+(?:\.\d+)?)\s*(?:个)?小时/);
  if (hours) return Math.round(Number(hours[1]) * 60);

  const minutes = text.match(/(\d{1,3})\s*分钟/);
  if (minutes) return Number(minutes[1]);
  return null;
}

/** 用户明确说了强度时优先采用，否则按运动项目的默认强度 */
function findIntensity(text: string, fallback: Intensity | null): Intensity | null {
  if (/低强度|轻松|放松/.test(text)) return "low";
  if (/高强度|大汗淋漓|练狠一点|冲一把/.test(text)) return "high";
  if (/中强度|出点汗|微微出汗/.test(text)) return "moderate";
  return fallback;
}

export function activityLabel(code: ActivityCode): string {
  return ACTIVITY_LABELS[code] ?? code;
}

/** 用本地规则把一句话解析成约练信息。没识别出来的字段是 null */
export function parseInviteLocally(text: string): ParseOutcome {
  const normalized = text.trim();
  const activity = findActivity(normalized);
  const time = parseTime(normalized);
  const place = findPlace(normalized);
  const duration = findDuration(normalized);
  // 与 B 的顺序一致：先做安全检查，命中后不再当作找搭子
  const safety = checkSafetyLocally(normalized);

  const wantsPartner = Boolean(activity) || /搭子|约|找人|一起/.test(normalized);
  const intent = safety.triggered ? "safety_concern" : wantsPartner ? "find_partner" : "unknown";
  const blocked = safety.triggered;

  const draft: InviteDraft = {
    activityCode: activity?.code ?? null,
    activityLabel: activity ? activityLabel(activity.code) : null,
    timeText: time?.label ?? null,
    place: place?.label ?? null,
    durationMinutes: duration,
    intensity: findIntensity(normalized, activity?.intensity ?? null),
  };

  const missingSlots = blocked ? [] : missingSlotsOf(draft);

  return {
    source: "local",
    intent,
    draft,
    missingSlots,
    needsClarification: intent === "find_partner" && missingSlots.length > 0,
    clarificationQuestion:
      intent === "find_partner" && missingSlots.length > 0
        ? `还差${missingSlots.map(describeSlot).join("、")}，补上就能约`
        : null,
    // 限制条件只能由 B 根据今天的状态给出，本地兜底时不做限制
    constraints: null,
    safety,
  };
}

/** 约练信息是否已经填完整 */
export function isDraftComplete(draft: InviteDraft): draft is ReadyInvite {
  return Boolean(
    draft.activityCode !== null &&
      draft.activityLabel !== null &&
      draft.timeText &&
      draft.place &&
      draft.intensity !== null,
  );
}

export function missingSlotsOf(draft: InviteDraft): string[] {
  const missing: string[] = [];
  if (draft.activityCode === null) missing.push("activity");
  if (!draft.timeText) missing.push("time_text");
  if (!draft.place) missing.push("location_preference");
  if (draft.intensity === null) missing.push("intensity");
  return missing;
}

/** 字段的中文名，用来生成追问文案 */
export function describeSlot(slot: string): string {
  const labels: Record<string, string> = {
    activity: "运动项目",
    time_text: "时间",
    location_preference: "地点",
    intensity: "强度",
  };
  return labels[slot] ?? slot;
}

/** 每个运动项目的默认强度，用户换项目时用 */
export const DEFAULT_INTENSITY: Record<ActivityCode, Intensity> = {
  walk: "low",
  run: "high",
  stretch: "low",
  mobility: "low",
  light_strength: "moderate",
  breathing: "low",
};

/**
 * 输入页的示例句子，方便用户直接点。
 * 第一句是演示时统一使用的句子；后两句与 B 后端测试里的解析用例保持一致。
 */
export const EXAMPLES = [
  "今晚七点找搭子一起去操场散步30分钟，低强度",
  "明早 8 点想找人跑步",
  "下午 4 点想找人散步",
];

/** 没识别出地点时可选的地点 */
export const PLACE_OPTIONS = PLACES.slice(0, 4).map((item) => item.label);

/** 没识别出时间时可选的时间 */
export const TIME_OPTIONS = ["今晚七点", "明早七点半", "明天下午四点", "周六上午九点"];

/** 时长的默认选项 */
export const DURATION_OPTIONS = [15, 20, 30, 45, 60];
