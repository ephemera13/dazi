import { z } from "zod";

import { apiRequest } from "@/lib/api-client";

export const DEMO_USER_ID = "demo_user_001";

const envelopeMetaSchema = z.object({
  source: z.literal("mock"),
  version: z.string().min(1),
  algorithm_version: z.string().min(1),
  generated_at: z.string().min(1),
});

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

const evidenceSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  value: z.string().min(1),
  baseline: z.string().min(1),
  impact: z.string().min(1),
  text: z.string().min(1),
  value_number: z.number().nullable(),
  unit: z.string().nullable(),
  display_text: z.string().nullable(),
});

const reasonSchema = z.object({
  conclusion: z.string().min(1),
  detail: z.string().min(1),
});

const microActionSchema = z.object({
  action_id: z.string().min(1),
  title: z.string().min(1),
  type: z.string().min(1),
  duration_minutes: z.number().int().positive(),
  intensity: z.enum(["low", "moderate"]),
  reason: z.string().min(1),
  suitable_for: z.array(z.string()),
  cautions: z.array(z.string()),
});

export const stateResultSchema = z.object({
  energy_score: z.number(),
  level: z.enum([
    "recovery_first",
    "light_activity",
    "stable",
    "energetic",
  ]),
  headline: z.string().min(1),
  summary: z.string().min(1),
  evidence: z.array(evidenceSchema),
  confidence: z.enum(["low", "medium", "high"]),
  safety: safetySchema,
  generated_at: z.string().min(1),
  sub_scores: z.object({
    sleep: z.number(),
    recovery: z.number(),
    activity: z.number(),
    subjective: z.number(),
  }),
  display_conclusion: z.enum(["恢复一下", "稳一稳", "往前一步"]),
  reasons: z.array(reasonSchema),
  recommended_actions: z.array(microActionSchema),
});

const stateEnvelopeSchema = z.object({
  data: stateResultSchema,
  meta: envelopeMetaSchema,
});

export type StateResult = z.infer<typeof stateResultSchema>;

export type StatusPresentation = {
  conclusion: StateResult["display_conclusion"];
  reasons: StateResult["reasons"];
  microAction: {
    title: string;
    detail: string;
  } | null;
};

export async function evaluateState(userId = DEMO_USER_ID): Promise<StateResult> {
  const response = await apiRequest("/api/v1/state/evaluate", {
    method: "POST",
    body: { user_id: userId },
    schema: stateEnvelopeSchema,
  });

  return response.data;
}

export function toStatusPresentation(
  result: StateResult,
): StatusPresentation {
  const action = result.recommended_actions[0];

  return {
    conclusion: result.display_conclusion,
    reasons: result.reasons,
    microAction: action
      ? {
          title: action.title,
          detail: action.reason,
        }
      : null,
  };
}
