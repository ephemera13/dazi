import type { RoomEvent } from "@/booking/types";
import { useBookingStore } from "@/stores/use-booking-store";

/** 后端没有启动时会走本地规则解析，这里直接用这个路径 */
async function parseLocally(text: string) {
  await useBookingStore.getState().parse(text);
}

describe("约练流程（store）", () => {
  beforeEach(() => {
    useBookingStore.getState().reset();
  });

  it("一句话为空时不解析", async () => {
    await parseLocally("   ");
    const state = useBookingStore.getState();
    expect(state.draft).toBeNull();
    expect(state.error).not.toBeNull();
  });

  it("解析 → 确认 → 找到候选搭子", async () => {
    await parseLocally("今晚七点想去操场散步半小时");
    const store = useBookingStore.getState();
    expect(store.parsing).toBe(false);
    expect(store.isDraftReady()).toBe(true);

    expect(store.confirm()).toBe(true);
    expect(useBookingStore.getState().room?.state).toBe("matching");

    await useBookingStore.getState().search();
    const candidates = useBookingStore.getState().candidates;
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.length).toBeLessThanOrEqual(4);
  });

  it("信息不完整时不能确认", async () => {
    await parseLocally("想找人拉伸");
    expect(useBookingStore.getState().confirm()).toBe(false);
    expect(useBookingStore.getState().error).toBe("还差一点信息没填，补一下就能约");

    useBookingStore.getState().fillDraft({ timeText: "今晚七点", place: "操场" });
    expect(useBookingStore.getState().isDraftReady()).toBe(true);
  });

  it("换项目时同时更新名称和默认强度", async () => {
    await parseLocally("今晚七点想去操场散步半小时");
    useBookingStore.getState().setActivity("run");
    expect(useBookingStore.getState().draft).toMatchObject({
      activityCode: "run",
      activityLabel: "跑步",
      intensity: "high",
    });
  });

  it("最多邀请两位搭子，进入房间后按状态签到、完成", async () => {
    await parseLocally("今晚七点想去操场散步半小时");
    useBookingStore.getState().confirm();
    await useBookingStore.getState().search();

    const { candidates } = useBookingStore.getState();
    for (const buddy of candidates) {
      useBookingStore.getState().toggleCandidate(buddy.id);
    }
    expect(useBookingStore.getState().selectedIds.length).toBeLessThanOrEqual(2);

    expect(useBookingStore.getState().enterRoom()).toBe(true);
    expect(useBookingStore.getState().room?.state).toBe("matched");

    const dispatch = (event: RoomEvent) => useBookingStore.getState().dispatch(event);

    expect(dispatch({ type: "check_in" })).toBe(true);
    expect(dispatch({ type: "cancel" })).toBe(false);
    expect(dispatch({ type: "complete" })).toBe(true);
    expect(useBookingStore.getState().room?.state).toBe("completed");
  });

  it("没有勾选搭子时不能进入房间", async () => {
    await parseLocally("今晚七点想去操场散步半小时");
    useBookingStore.getState().confirm();
    await useBookingStore.getState().search();

    expect(useBookingStore.getState().enterRoom()).toBe(false);
    expect(useBookingStore.getState().room?.state).toBe("matching");
  });
});
