import { z } from "zod";

import { apiRequest } from "@/lib/api-client";

import { missingSlotsOf, parseInviteLocally } from "./local-parse";
import {
  type ActivityCode,
  type InviteDraft,
  type ParseOutcome,
  type PartnerConstraints,
  type SafetyResult,
} from "./types";

/**
 * B 的解析接口：POST /api/v1/chat/parse
 *
 * 输入 { user_id, text }，返回统一信封 { data, meta }，其中 data 是 ParseResult。
 * 后端字段一律 snake_case，在这个文件里转成页面使用的 camelCase（契约 2.3 节）。
 * 接口连不上时改用本地规则解析，结果里 source 标为 "local"。
 */

export const DEMO_USER_ID = "demo_user_001";

export const PARSE_ENDPOINT = "/api/v1/chat/parse";

const intensitySchema = z.enum(["low", "moderate", "high"]);
const levelSchema = z.enum([
  "recovery_first",
  "light_activity",
  "stable",
  "energetic",
]);
const intentSchema = z.enum([
  "query_state",
  "request_micro_action",
  "find_partner",
  "log_feeling",
  "safety_concern",
  "unknown",
]);

const ACTIVITY_CODES: readonly ActivityCode[] = [
  "walk",
  "run",
  "stretch",
  "mobility",
  "light_strength",
  "breathing",
];

function isActivityCode(value: string): value is ActivityCode {
  return (ACTIVITY_CODES as readonly string[]).includes(value);
}

/** 不是约定代码的运动类型不采用，按没识别出来处理 */
function activityCode(value: string | null): ActivityCode | null {
  return value !== null && isActivityCode(value) ? value : null;
}

function activityCodes(values: string[]): ActivityCode[] {
  return values.filter(isActivityCode);
}

const safetySchema = z.object({
  triggered: z.boolean(),
  level: z.enum(["none", "stop_and_seek_help"]),
  category: z.enum([
    "none",
    "physical_symptom",
    "injury_pain",
    "emotional_crisis",
  ]),
  message: z.string().nullable(),
  allow_exercise_recommendation: z.boolean(),
});

const partnerConstraintsSchema = z.object({
  max_intensity: intensitySchema,
  suitable_activities: z.array(z.string()),
  avoid_activities: z.array(z.string()),
  safety_triggered: z.boolean(),
  energy_level: levelSchema,
});

const parseResultSchema = z.object({
  intent: intentSchema,
  activity: z.string().nullable(),
  time_text: z.string().nullable(),
  duration_minutes: z.number().nullable(),
  intensity: intensitySchema.nullable(),
  location_preference: z.string().nullable(),
  missing_slots: z.array(z.string()),
  needs_clarification: z.boolean(),
  clarification_question: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  safety: safetySchema.nullable(),
  activity_code: z.string().nullable(),
  activity_label: z.string().nullable(),
  scheduled_at: z.string().nullable(),
  partner_constraints: partnerConstraintsSchema.nullable(),
});

const parseResponseSchema = z.object({
  data: parseResultSchema,
});

type RawParseResult = z.infer<typeof parseResultSchema>;

/** 把 B 返回的字段转成页面使用的结构 */
function toOutcome(result: RawParseResult): ParseOutcome {
  const draft: InviteDraft = {
    activityCode: activityCode(result.activity_code),
    activityLabel: result.activity_label,
    timeText: result.time_text,
    place: result.location_preference,
    durationMinutes: result.duration_minutes,
    intensity: result.intensity,
  };

  const rawConstraints = result.partner_constraints;
  let constraints: PartnerConstraints | null = null;

  if (rawConstraints) {
    constraints = {
      maxIntensity: rawConstraints.max_intensity,
      suitableActivities: activityCodes(rawConstraints.suitable_activities),
      avoidActivities: activityCodes(rawConstraints.avoid_activities),
      safetyTriggered: rawConstraints.safety_triggered,
      energyLevel: rawConstraints.energy_level,
    };
  }

  const safety: SafetyResult | null = result.safety
    ? {
        triggered: result.safety.triggered,
        level: result.safety.level,
        category: result.safety.category,
        message: result.safety.message,
        allowExerciseRecommendation: result.safety.allow_exercise_recommendation,
      }
    : null;

  return {
    source: "server",
    intent: result.intent,
    draft,
    // B 没有给出缺失项时，由前端按字段补算
    missingSlots:
      result.missing_slots.length > 0
        ? result.missing_slots
        : missingSlotsOf(draft),
    needsClarification: result.needs_clarification,
    clarificationQuestion: result.clarification_question,
    constraints,
    safety,
  };
}

/**
 * 把一句话交给 B 解析。
 * 接口不可用时自动改用本地规则，页面通过 source 区分两种来源。
 */
export async function parseText(
  text: string,
  userId: string = DEMO_USER_ID,
): Promise<ParseOutcome> {
  try {
    const response = await apiRequest(PARSE_ENDPOINT, {
      method: "POST",
      body: { user_id: userId, text },
      schema: parseResponseSchema,
    });
    return toOutcome(response.data);
  } catch {
    return parseInviteLocally(text);
  }
}
