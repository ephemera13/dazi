import { create } from "zustand";

import { readSetting, writeSetting } from "@/storage/database";

export type PrivacyDecision = "undecided" | "granted" | "deferred";

const PRIVACY_DECISION_KEY = "privacy_decision";

type AppState = {
  hydrated: boolean;
  privacyDecision: PrivacyDecision;
  privacyUpdatedAt: string | null;
  hydrate: () => Promise<void>;
  setPrivacyDecision: (decision: PrivacyDecision) => Promise<void>;
};

function isPrivacyDecision(value: string | null): value is PrivacyDecision {
  return value === "undecided" || value === "granted" || value === "deferred";
}

export const useAppStore = create<AppState>((set) => ({
  hydrated: false,
  privacyDecision: "undecided",
  privacyUpdatedAt: null,

  hydrate: async () => {
    try {
      const stored = await readSetting(PRIVACY_DECISION_KEY);
      set({
        privacyDecision: isPrivacyDecision(stored) ? stored : "undecided",
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setPrivacyDecision: async (decision) => {
    const updatedAt = new Date().toISOString();

    set({
      privacyDecision: decision,
      privacyUpdatedAt: updatedAt,
    });

    try {
      await writeSetting(PRIVACY_DECISION_KEY, decision);
    } catch {
      // The in-memory choice remains usable even if local persistence fails.
    }
  },
}));
