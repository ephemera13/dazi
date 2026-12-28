import React from "react";
import * as transport from "@/lib/api-client";
import { DEMO_USER_ID } from "@/lib/state-api";
import { ReportActions } from "../report/ReportActions";
import { ThemeProvider } from "@/theme";
import { ToastProvider } from "@/components/Toast";
import {
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FeedbackForm } from "../feedback/FeedbackForm";
import { FeedbackScreen } from "../feedback/FeedbackScreen";
import { feedbackRecords } from "../feedback/feedbackMock";
import { WeeklyReportScreen } from "../weekly/WeeklyReportScreen";
import { ReportModal } from "../report/ReportModal";
import { BlockConfirmModal } from "../report/BlockConfirmModal";
import { AnonymousCard } from "../anonymous/AnonymousCard";
import { AnonymousFeedScreen } from "../anonymous/AnonymousFeedScreen";
import { anonymousPosts } from "../anonymous/anonymousMock";
import { submittedReports, blockedUsers } from "../report/reportMock";
import { useReportUiStore } from "../report/reportStore";
import { useDemo } from "../mock/useDemo";

jest.mock("expo-router", () => ({ useRouter: () => ({ canGoBack: () => false }) }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.setTimeout(15000);

configure({ asyncUtilTimeout: 3500 });
const pending = feedbackRecords[0]!;
beforeEach(() => {
  feedbackRecords[0] = pending;
  submittedReports.length = 0;
  blockedUsers.length = 0;
  useReportUiStore.setState({ reportTarget: undefined, blockTarget: undefined });
  useDemo.setState({ read: "success", write: "success", single: false });
});
/** 每个用例使用独立缓存，走真实的本地 Mock 请求和页面。 */
function mount(node: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ToastProvider>{node}</ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}
function press(name: string) {
  return fireEvent.press(screen.getByRole("button", { name }));
}

it("未评分禁用，选星、切换多选和输入 300 字后提交", async () => {
  const submit = jest.fn();
  await mount(<FeedbackForm id="x" onSubmit={submit} />);
  expect(screen.getByRole("button", { name: "提交反馈" })).toBeDisabled();
  await press("提交反馈");
  expect(submit).not.toHaveBeenCalled();
  await press("5 星");
  await press("节奏合适");
  await press("准时到达");
  await press("准时到达");
  await fireEvent.changeText(screen.getByLabelText("文字反馈"), "好".repeat(301));
  await press("提交反馈");
  expect(submit).toHaveBeenCalledWith({
    id: "x",
    rating: 5,
    tags: ["节奏合适"],
    comment: "好".repeat(300),
  });
});

it("本地反馈提交后显示成功，进入只读并跳转周报", async () => {
  const go = jest.fn();
  await mount(<FeedbackScreen demo onWeekly={go} />);
  await screen.findByText("提交反馈");
  await press("4 星");
  await press("提交反馈");
  expect(await screen.findByText("提交中…")).toBeTruthy();
  expect(await screen.findByText("反馈提交成功，感谢你的分享！")).toBeTruthy();
  expect(screen.queryByLabelText("文字反馈")).toBeNull();
  expect(screen.getByText("评分 · 4 星")).toBeTruthy();
  await press("查看周报");
  expect(go).toHaveBeenCalledTimes(1);
});
it("取消、未履约和已提交均不出现表单", async () => {
  await mount(<FeedbackScreen demo roomId="room-099" />);
  expect(await screen.findByText("这次约练已取消，无需填写评分。")).toBeTruthy();
  await press("健走 · 未履约");
  expect(screen.getByText("这次约练未履约，无需填写评分。")).toBeTruthy();
  await press("操场散步 · 已提交");
  expect(screen.getByText("已提交反馈")).toBeTruthy();
  expect(screen.queryByText("提交反馈")).toBeNull();
});
it("周报加载后显示真实空态", async () => {
  useDemo.setState({ read: "empty" });
  await mount(<WeeklyReportScreen demo />);
  expect(screen.getByText("正在生成本周报告…")).toBeTruthy();
  expect(await screen.findByText("本周还没有运动记录")).toBeTruthy();
  expect(screen.getByText("完成一次约练后生成周报")).toBeTruthy();
  expect(screen.queryByText(/NaN|Infinity/)).toBeNull();
});
it("周报网络错误显示重试，点击后恢复图表", async () => {
  useDemo.setState({ read: "error" });
  await mount(<WeeklyReportScreen demo />);
  await screen.findByText(/网络连接失败，请重试。/);
  await press("重试");
  expect(await screen.findByText("每日运动时长（分钟）")).toBeTruthy();
  expect(screen.getByText("105 分钟")).toBeTruthy();
});
it("未选择举报原因无法提交，说明最多 200 字", async () => {
  await mount(
    <ReportModal
      demo
      visible
      target={{ targetType: "feedback", targetId: "x" }}
      onClose={jest.fn()}
      onSuccess={jest.fn()}
    />,
  );
  expect(screen.getByRole("button", { name: "提交举报" })).toBeDisabled();
  await press("提交举报");
  expect(submittedReports).toHaveLength(0);
  await press("其他");
  await fireEvent.changeText(screen.getByLabelText("补充说明"), "字".repeat(201));
  expect(screen.getByText("200/200")).toBeTruthy();
  expect(screen.getByRole("button", { name: "提交举报" })).toBeEnabled();
});
it("第二张卡片的举报目标正确，失败重试后关闭", async () => {
  useDemo.setState({ write: "error" });
  await mount(<AnonymousFeedScreen demo />);
  const buttons = await screen.findAllByRole("button", { name: "举报" });
  await fireEvent.press(buttons[1]!);
  await press("违规内容");
  await press("提交举报");
  await screen.findByRole("button", { name: "重试" });
  expect(submittedReports).toHaveLength(0);
  await press("重试");
  await screen.findByText("举报已在本地记录，未发送至平台。");
  expect(screen.queryByText("举报内容")).toBeNull();
  expect(submittedReports[0]).toMatchObject({ targetId: "anon-2", reason: "违规内容" });
});
it("拉黑确认弹窗可以取消或确认", async () => {
  const cancel = jest.fn(),
    confirm = jest.fn();
  await mount(<BlockConfirmModal visible onCancel={cancel} onConfirm={confirm} />);
  await press("取消");
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(confirm).not.toHaveBeenCalled();
  await press("确认拉黑");
  expect(confirm).toHaveBeenCalledTimes(1);
});
it("约练记录拉黑成功才提示，取消不写入", async () => {
  await mount(<FeedbackScreen demo />);
  await screen.findByText("拉黑");
  await press("拉黑");
  await press("取消");
  expect(blockedUsers).toHaveLength(0);
  await press("拉黑");
  await press("确认拉黑");
  await waitFor(() =>
    expect(screen.getByText("本地演示已拉黑，匹配结果不会改变。")).toBeTruthy(),
  );
  expect(blockedUsers).toEqual([{ targetUserId: "p1", blocked: true }]);
});
it("匿名卡片不渲染姓名、头像、学校、电话、位置等额外字段", async () => {
  const dirty = {
    ...anonymousPosts[0]!,
    name: "测试姓名甲",
    avatar: "avatar-secret",
    school: "示例大学",
    phone: "13800000000",
    location: "测试楼",
  };
  const result = await mount(<AnonymousCard post={dirty} onReport={jest.fn()} />);
  expect(screen.getByText("匿名搭子")).toBeTruthy();
  expect(screen.getByText(dirty.content)).toBeTruthy();
  expect(JSON.stringify(result.toJSON())).not.toMatch(
    /测试姓名甲|avatar-secret|示例大学|13800000000|测试楼/,
  );
});

it("多人反馈选定搭子之前不能提交，选中第二位后随评分提交", async () => {
  const submit = jest.fn();
  await mount(
    <FeedbackForm
      id="pair"
      buddies={[
        { id: "b1", name: "小禾" },
        { id: "b2", name: "阿蓝" },
      ]}
      onSubmit={submit}
    />,
  );
  await press("5 星");
  expect(screen.getByRole("button", { name: "提交反馈" })).toBeDisabled();
  await press("阿蓝");
  await press("提交反馈");
  expect(submit).toHaveBeenCalledWith(
    expect.objectContaining({ buddyId: "b2", rating: 5 }),
  );
});

const responseMeta = {
  source: "mock",
  version: "v1.1",
  algorithm_version: "state-v1",
  generated_at: "2026-12-27T10:00:00Z",
};
afterEach(() => {
  jest.restoreAllMocks();
});

it("普通匿名页不读取演示开关，断网重试后可以举报 B 返回的内容", async () => {
  useDemo.setState({ read: "empty", write: "error" });
  const api = jest.spyOn(transport, "apiRequest");
  api.mockRejectedValueOnce(new TypeError("offline"));
  api.mockImplementationOnce(async (_path, { schema }) =>
    schema.parse({
      meta: responseMeta,
      data: {
        items: [
          {
            id: "af_003",
            activity_type: "breathing",
            intensity: "low",
            anonymous: true,
            like_count: 21,
            created_at: "2026-12-27T08:00:00Z",
            content: "睡前做了呼吸练习。",
            author_id: "hidden",
          },
        ],
      },
    }),
  );
  api.mockImplementationOnce(async (_path, { schema }) =>
    schema.parse({
      meta: responseMeta,
      data: {
        accepted: true,
        report_id: "r1",
        target_type: "feedback",
        target_id: "af_003",
      },
    }),
  );
  await mount(<AnonymousFeedScreen />);
  await screen.findByText("记录仍在。网络连接失败，请重试。");
  await press("重试");
  await screen.findByText("睡前做了呼吸练习。");
  expect(screen.getByText("呼吸")).toBeTruthy();
  expect(screen.queryByText("本地演示 · 页面数据")).toBeNull();
  await press("举报");
  await press("其他");
  await press("提交举报");
  await waitFor(() => expect(screen.queryByText("举报内容")).toBeNull());
  expect(screen.getAllByText("举报已提交。").length).toBeGreaterThan(0);
  expect(api.mock.calls.map(([path]) => path)).toEqual([
    "/api/v1/anonymous/feed",
    "/api/v1/anonymous/feed",
    "/api/v1/reports",
  ]);
  expect(api.mock.calls[2]?.[1].body).toMatchObject({
    target_type: "feedback",
    target_id: "af_003",
  });
  expect(submittedReports).toHaveLength(0);
});
it("联调拉黑失败时弹层保留，重试使用同一位搭子的 HTTP 请求", async () => {
  const api = jest.spyOn(transport, "apiRequest");
  const body = { user_id: DEMO_USER_ID, target_user_id: "selected-buddy", blocked: true };
  api.mockRejectedValueOnce(new TypeError("offline"));
  api.mockImplementationOnce(async (_path, { schema }) =>
    schema.parse({ meta: responseMeta, data: body }),
  );
  await mount(<ReportActions targetUserId="selected-buddy" />);
  await press("拉黑");
  await press("确认拉黑");
  await screen.findByText("网络连接失败，请重试。");
  await press("重试");
  await screen.findByText("已拉黑");
  expect(api).toHaveBeenCalledTimes(2);
  for (const [path, options] of api.mock.calls) {
    expect(path).toBe("/api/v1/blocks");
    expect(options.body).toEqual(body);
  }
  expect(blockedUsers).toHaveLength(0);
});
