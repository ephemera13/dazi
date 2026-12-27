import { create } from "zustand";
import type { BlockPayload, ReportPayload } from "./reportTypes";
/** Zustand 仅保存当前页面临时举报/拉黑目标，不保存接口数据。 */
interface ReportUiState {
  reportTarget?: Pick<ReportPayload, "targetType" | "targetId">;
  blockTarget?: BlockPayload;
  setReportTarget: (target?: Pick<ReportPayload, "targetType" | "targetId">) => void;
  setBlockTarget: (target?: BlockPayload) => void;
}
export const useReportUiStore = create<ReportUiState>((set) => ({
  setReportTarget: (reportTarget) => set({ reportTarget }),
  setBlockTarget: (blockTarget) => set({ blockTarget }),
}));
