import { create } from "zustand";

import {
  ACTIVITY_LABELS,
  type ActivityCode,
  type Buddy,
  EVENT_LABELS,
  type Invite,
  type InviteDraft,
  type ParseOutcome,
  type ReadyInvite,
  type Room,
  type RoomEvent,
} from "@/booking/types";
import { DEFAULT_INTENSITY, isDraftComplete } from "@/booking/local-parse";
import { matchCandidates, MAX_INVITE } from "@/booking/matching";
import { canHandle, createRoom, transition } from "@/booking/machine";
import { parseText } from "@/booking/parse";

/** 匹配需要的等待时间，用来展示“正在找搭子”的状态 */
const MATCH_DELAY_MS = 500;

/** 没说时长时默认按 30 分钟 */
const DEFAULT_DURATION_MINUTES = 30;

type BookingStore = {
  /** 用户在输入框里写的话 */
  text: string;
  /** 正在解析 */
  parsing: boolean;
  /** 最近一次解析的完整结果，还没解析时是 null */
  outcome: ParseOutcome | null;
  /** 解析出、等用户确认的约练信息，用户可以修改 */
  draft: InviteDraft | null;
  /** 输入区下方要显示的提示 */
  error: string | null;

  /** 正在寻找搭子 */
  searching: boolean;
  /** 已经找过一次（用来区分「还没找」和「没找到」） */
  searched: boolean;
  /** 匹配到的候选搭子 */
  candidates: Buddy[];
  /** 用户勾选要邀请的搭子 */
  selectedIds: string[];
  /** 当前所在的约练房间，还没有约练时是 null */
  room: Room | null;

  /** 把一句话交给 B 解析 */
  parse: (text: string) => Promise<void>;
  /** 补填时间、地点或时长 */
  fillDraft: (patch: DraftPatch) => void;
  /** 换一个运动项目，同时更新名称和默认强度 */
  setActivity: (code: ActivityCode) => void;
  /** 约练信息是否已填完整 */
  isDraftReady: () => boolean;
  /** 确认约练，开始寻找搭子 */
  confirm: () => boolean;
  /** 寻找搭子 */
  search: () => Promise<void>;
  /** 勾选或取消勾选一位候选搭子 */
  toggleCandidate: (id: string) => void;
  /** 带着勾选的搭子进入房间 */
  enterRoom: () => boolean;
  /** 在房间上执行一个动作。成功返回 true，动作不被允许时返回 false */
  dispatch: (event: RoomEvent) => boolean;
  /** 清空，回到最开始 */
  reset: () => void;
};

/** 用户可以在确认页补填的字段 */
export type DraftPatch = Partial<
  Pick<InviteDraft, "timeText" | "place" | "durationMinutes">
>;

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toInvite(draft: ReadyInvite): Invite {
  return {
    ...draft,
    durationMinutes: draft.durationMinutes ?? DEFAULT_DURATION_MINUTES,
  };
}

export const useBookingStore = create<BookingStore>((set, get) => ({
  text: "",
  parsing: false,
  outcome: null,
  draft: null,
  error: null,
  searching: false,
  searched: false,
  candidates: [],
  selectedIds: [],
  room: null,

  parse: async (text) => {
    const trimmed = text.trim();

    if (!trimmed) {
      set({ error: "先说说想怎么动一动，比如「今晚七点去操场散步」" });
      return;
    }

    set({ parsing: true, error: null, text: trimmed });
    try {
      const outcome = await parseText(trimmed);
      set({ outcome, draft: outcome.draft, candidates: [], room: null, selectedIds: [] });
    } finally {
      set({ parsing: false });
    }
  },

  fillDraft: (patch) => {
    const draft = get().draft;
    if (!draft) return;
    set({ draft: { ...draft, ...patch }, error: null });
  },

  setActivity: (code) => {
    const draft = get().draft;
    if (!draft) return;
    set({
      draft: {
        ...draft,
        activityCode: code,
        activityLabel: ACTIVITY_LABELS[code],
        intensity: DEFAULT_INTENSITY[code],
      },
      error: null,
    });
  },

  isDraftReady: () => {
    const draft = get().draft;
    return draft !== null && isDraftComplete(draft);
  },

  confirm: () => {
    const { draft, outcome } = get();
    // 安全提醒触发后不进入匹配页，页面入口和这里各拦一次
    if (outcome?.safety?.triggered || outcome?.constraints?.safetyTriggered) {
      set({ error: "今天先照顾好自己，暂时不安排约练" });
      return false;
    }

    if (!draft || !isDraftComplete(draft)) {
      set({ error: "还差一点信息没填，补一下就能约" });
      return false;
    }

    const room = createRoom(`room-${Date.now()}`, toInvite(draft), outcome?.constraints ?? null);
    set({
      room,
      candidates: [],
      selectedIds: [],
      searched: false,
      error: null,
    });
    return true;
  },

  search: async () => {
    const room = get().room;
    if (!room || room.state !== "matching" || get().searching) return;

    set({ searching: true });
    try {
      await delay(MATCH_DELAY_MS);
      set({ candidates: matchCandidates(room.invite, room.constraints), searched: true });
    } finally {
      set({ searching: false });
    }
  },

  toggleCandidate: (id) => {
    const { selectedIds, candidates } = get();
    if (selectedIds.includes(id)) {
      set({ selectedIds: selectedIds.filter((item) => item !== id) });
      return;
    }
    if (selectedIds.length >= MAX_INVITE || !candidates.some((item) => item.id === id)) return;
    set({ selectedIds: [...selectedIds, id] });
  },

  enterRoom: () => {
    const { room, candidates, selectedIds } = get();
    if (!room || room.state !== "matching") return false;

    const buddies = candidates.filter((item) => selectedIds.includes(item.id));
    if (buddies.length === 0) {
      set({ error: "先选一位搭子再进入房间" });
      return false;
    }

    set({ room: transition(room, { type: "match", buddies }), error: null });
    return true;
  },

  dispatch: (event) => {
    const room = get().room;
    if (!room) return false;

    if (!canHandle(room, event)) {
      set({ error: `现在不能「${EVENT_LABELS[event.type]}」` });
      return false;
    }

    set({ room: transition(room, event), error: null });
    return true;
  },

  reset: () => {
    set({
      text: "",
      parsing: false,
      outcome: null,
      draft: null,
      error: null,
      searching: false,
      searched: false,
      candidates: [],
      selectedIds: [],
      room: null,
    });
  },
}));
