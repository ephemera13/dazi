import { feedbackPayloadSchema, feedbackRecordSchema } from './feedbackSchema';
import { feedbackRecords } from './feedbackMock';
import { request, type Options } from '../mock/mockData';
import type { FeedbackPayload } from './feedbackTypes';

/** 校验并返回副本，避免请求缓存与内存数据共享引用。 */
export function getFeedbackList(options: Options = {}) {
  return request(options, (mode) =>
    feedbackRecordSchema.array().parse(mode === 'empty' ? [] : feedbackRecords),
  );
}

/** 在写入前检查状态，防止并发点击重复提交。 */
export function submitFeedback(payload: FeedbackPayload, options: Options = {}) {
  return request(
    options,
    () => {
      const valid = feedbackPayloadSchema.parse(payload);
      const index = feedbackRecords.findIndex((row) => row.id === valid.id);
      const row = feedbackRecords[index];
      if (!row) throw new Error('找不到这条约练记录。');
      if (row.status !== 'completed') throw new Error('仅已完成的约练可以评分。');
      if (row.submittedAt) throw new Error('这条反馈已提交，请勿重复提交。');
      const result = feedbackRecordSchema.parse({
        ...row,
        ...valid,
        submittedAt: new Date().toISOString(),
      });
      feedbackRecords[index] = result;
      return result;
    },
    true,
  );
}
