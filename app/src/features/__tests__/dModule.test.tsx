import React from 'react';
import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FeedbackForm } from '../feedback/FeedbackForm';
import { FeedbackScreen } from '../feedback/FeedbackScreen';
import { feedbackRecords } from '../feedback/feedbackMock';
import { WeeklyReportScreen } from '../weekly/WeeklyReportScreen';
import { ReportModal } from '../report/ReportModal';
import { BlockConfirmModal } from '../report/BlockConfirmModal';
import { AnonymousCard } from '../anonymous/AnonymousCard';
import { AnonymousFeedScreen } from '../anonymous/AnonymousFeedScreen';
import { anonymousPosts } from '../anonymous/anonymousMock';
import { submittedReports, blockedUsers } from '../report/reportMock';
import { useReportUiStore } from '../report/reportStore';
import { useDemo } from '../mock/useDemo';

configure({ asyncUtilTimeout: 3500 });
const pending = feedbackRecords[0];
beforeEach(() => {
  feedbackRecords[0] = pending;
  submittedReports.length = 0;
  blockedUsers.length = 0;
  useReportUiStore.setState({ reportTarget: undefined, blockTarget: undefined });
  useDemo.setState({ read: 'success', write: 'success', single: false });
});
/** 每个用例使用独立缓存，走真实的本地 Mock 请求和页面。 */
function mount(node: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}
function press(name: string) {
  fireEvent.press(screen.getByRole('button', { name }));
}

it('未评分禁用，选星、切换多选和输入 300 字后提交', () => {
  const submit = jest.fn();
  mount(<FeedbackForm id="x" onSubmit={submit} />);
  expect(screen.getByRole('button', { name: '提交反馈' })).toBeDisabled();
  press('提交反馈');
  expect(submit).not.toHaveBeenCalled();
  press('5 星');
  press('节奏合适');
  press('准时到达');
  press('准时到达');
  fireEvent.changeText(screen.getByLabelText('文字反馈'), '好'.repeat(301));
  press('提交反馈');
  expect(submit).toHaveBeenCalledWith({
    id: 'x',
    rating: 5,
    tags: ['节奏合适'],
    comment: '好'.repeat(300),
  });
});

it('真实反馈提交后显示成功，进入只读并跳转周报', async () => {
  const go = jest.fn();
  mount(<FeedbackScreen onWeekly={go} />);
  await screen.findByText('提交反馈');
  press('4 星');
  press('提交反馈');
  expect(await screen.findByText('提交中…')).toBeTruthy();
  expect(await screen.findByText('反馈提交成功，感谢你的分享！')).toBeTruthy();
  expect(screen.queryByLabelText('文字反馈')).toBeNull();
  expect(screen.getByText('评分 · 4 星')).toBeTruthy();
  press('查看周报');
  expect(go).toHaveBeenCalledTimes(1);
});
it('取消、未履约和已提交均不出现表单', async () => {
  mount(<FeedbackScreen roomId="room-099" />);
  expect(await screen.findByText('这次约练已取消，无需填写评分。')).toBeTruthy();
  press('健走 · 未履约');
  expect(screen.getByText('这次约练未履约，无需填写评分。')).toBeTruthy();
  press('操场散步 · 已提交');
  expect(screen.getByText('已提交反馈')).toBeTruthy();
  expect(screen.queryByText('提交反馈')).toBeNull();
});
it('周报加载后显示真实空态', async () => {
  useDemo.setState({ read: 'empty' });
  mount(<WeeklyReportScreen />);
  expect(screen.getByText('正在生成本周报告…')).toBeTruthy();
  expect(await screen.findByText('本周还没有运动记录')).toBeTruthy();
  expect(screen.getByText('完成一次约练后生成周报')).toBeTruthy();
  expect(screen.queryByText(/NaN|Infinity/)).toBeNull();
});
it('周报网络错误显示重试，点击后恢复图表', async () => {
  useDemo.setState({ read: 'error' });
  mount(<WeeklyReportScreen />);
  await screen.findByText('网络连接失败，请重试。');
  press('重试');
  expect(await screen.findByText('每日运动时长（分钟）')).toBeTruthy();
  expect(screen.getByText('105 分钟')).toBeTruthy();
});
it('未选择举报原因无法提交，说明最多 200 字', () => {
  mount(
    <ReportModal
      visible
      target={{ targetType: 'feedback', targetId: 'x' }}
      onClose={jest.fn()}
      onSuccess={jest.fn()}
    />,
  );
  expect(screen.getByRole('button', { name: '提交举报' })).toBeDisabled();
  press('提交举报');
  expect(submittedReports).toHaveLength(0);
  press('其他');
  fireEvent.changeText(screen.getByLabelText('补充说明'), '字'.repeat(201));
  expect(screen.getByText('200/200')).toBeTruthy();
  expect(screen.getByRole('button', { name: '提交举报' })).toBeEnabled();
});
it('第二张卡片的举报目标正确，失败重试后关闭', async () => {
  useDemo.setState({ write: 'error' });
  mount(<AnonymousFeedScreen />);
  const buttons = await screen.findAllByRole('button', { name: '举报' });
  fireEvent.press(buttons[1]);
  press('违规内容');
  press('提交举报');
  await screen.findByText('重试');
  expect(submittedReports).toHaveLength(0);
  press('重试');
  await screen.findByText('举报已提交，感谢你的反馈。');
  expect(screen.queryByText('举报内容')).toBeNull();
  expect(submittedReports[0]).toMatchObject({ targetId: 'anon-2', reason: '违规内容' });
});
it('拉黑确认弹窗可以取消或确认', () => {
  const cancel = jest.fn(),
    confirm = jest.fn();
  mount(<BlockConfirmModal visible onCancel={cancel} onConfirm={confirm} />);
  press('取消');
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(confirm).not.toHaveBeenCalled();
  press('确认拉黑');
  expect(confirm).toHaveBeenCalledTimes(1);
});
it('约练记录拉黑成功才提示，取消不写入', async () => {
  mount(<FeedbackScreen />);
  await screen.findByText('拉黑');
  press('拉黑');
  press('取消');
  expect(blockedUsers).toHaveLength(0);
  press('拉黑');
  press('确认拉黑');
  await waitFor(() => expect(screen.getByText('已拉黑这位搭子。')).toBeTruthy());
  expect(blockedUsers).toEqual([{ targetUserId: 'p1', blocked: true }]);
});
it('匿名卡片不渲染姓名、头像、学校、电话、位置等额外字段', () => {
  const dirty = {
    ...anonymousPosts[0],
    name: '测试姓名甲',
    avatar: 'avatar-secret',
    school: '示例大学',
    phone: '13800000000',
    location: '测试楼',
  };
  const result = mount(<AnonymousCard post={dirty} onReport={jest.fn()} />);
  expect(screen.getByText('匿名搭子')).toBeTruthy();
  expect(screen.getByText(dirty.content)).toBeTruthy();
  expect(JSON.stringify(result.toJSON())).not.toMatch(
    /测试姓名甲|avatar-secret|示例大学|13800000000|测试楼/,
  );
});
