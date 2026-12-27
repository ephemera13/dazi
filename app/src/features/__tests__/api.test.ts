import { getFeedbackList, submitFeedback } from "../feedback/feedbackApi";
import { getWeeklyReport, weeklySchema } from "../weekly/weeklyApi";
import { getAnonymousFeed, postSchema } from "../anonymous/anonymousApi";
import { submitReport, blockUser } from "../report/reportApi";
import { submittedReports, blockedUsers } from "../report/reportMock";
import { anonymousPosts } from "../anonymous/anonymousMock";
import { feedbackPayloadSchema } from "../feedback/feedbackSchema";
import type { Options } from "../mock/mockData";
const payload = { id: "fb-pending", rating: 5, tags: [], comment: "" };
const writes = [
  (o: Options) => submitFeedback(payload, o),
  (o: Options) => submitReport({ targetType: "room", targetId: "r", reason: "其他" }, o),
  (o: Options) => blockUser({ targetUserId: "p", blocked: true }, o),
];
it.each(["error", "timeout", "invalid"] as const)(
  "六个接口支持 %s，失败无副作用",
  async (scenario) => {
    for (const fn of [getFeedbackList, getWeeklyReport, getAnonymousFeed, ...writes]) {
      await expect(fn({ scenario, delayMs: 0 })).rejects.toThrow(
        { error: "网络连接失败", timeout: "请求超时", invalid: "数据缺少字段" }[scenario],
      );
    }
    expect(blockedUsers).toHaveLength(0);
    expect(submittedReports).toHaveLength(0);
  },
);
it("空响应、全零和单次周报", async () => {
  const empty = { scenario: "empty", delayMs: 0 } as const;
  expect(await getFeedbackList(empty)).toEqual([]);
  expect(await getAnonymousFeed(empty)).toEqual([]);
  expect((await getWeeklyReport(empty)).totalMinutes).toBe(0);
  const single = await getWeeklyReport({ variant: "single", delayMs: 0 });
  expect(single.completedCount).toBe(1);
  expect(single.dailyMinutes).toHaveLength(7);
  for (const write of writes)
    await expect(write(empty)).rejects.toThrow("未收到提交结果");
});
it("拒绝缺字段、超长、越界评分和重复提交", async () => {
  expect(weeklySchema.safeParse({ completedCount: 0 }).success).toBe(false);
  expect(
    feedbackPayloadSchema.safeParse({ ...payload, comment: "a".repeat(301) }).success,
  ).toBe(false);
  for (const rating of [0, 1.5, 6])
    expect(feedbackPayloadSchema.safeParse({ ...payload, rating }).success).toBe(false);
  await expect(
    submitFeedback({ ...payload, id: "fb-cancelled" }, { delayMs: 0 }),
  ).rejects.toThrow("仅已完成");
  await submitFeedback(payload, { delayMs: 0 });
  await expect(submitFeedback(payload, { delayMs: 0 })).rejects.toThrow("请勿重复提交");
});
it("匿名边界移除额外字段、隐藏未经审核的正文并拒绝实名标记", () => {
  const result = postSchema.parse({
    ...anonymousPosts[0],
    phone: "12345",
    content: "我叫测试姓名甲",
  });
  expect(result).not.toHaveProperty("phone");
  expect(result.content).not.toContain("测试姓名甲");
  expect(postSchema.safeParse({ ...anonymousPosts[0], anonymous: false }).success).toBe(
    false,
  );
});
