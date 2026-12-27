import { type ExplanationItem } from "@/components/ExplanationCard";
import { type StatusConclusion } from "@/components/StatusCard";

// UI 示例数据仅用于 A 交付公共组件和页面骨架，B 接入后由真实状态契约替换。
export const statusPreview = {
  conclusion: "恢复一下" as StatusConclusion,
  updatedLabel: "刚刚更新",
  reasons: [
    {
      conclusion: "最近的节奏偏满",
      detail: "连续几段活动间隔较短，今天更适合把强度放轻。",
    },
    {
      conclusion: "恢复感还可以",
      detail: "不需要完全停下来，短时间、低负荷的微行动更合适。",
    },
    {
      conclusion: "先照顾可持续性",
      detail: "今天完成一点就很好，不以步数或分数增加压力。",
    },
  ] satisfies readonly ExplanationItem[],
  microAction: {
    title: "走两分钟",
    detail: "离开座位，轻松走一小圈，保持能正常说话的速度。",
    durationLabel: "2 分钟",
  },
} as const;
