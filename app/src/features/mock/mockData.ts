import { z } from "zod";

// 这里可统一切换默认场景，也可单独覆盖写操作。
export const scenarios = [
  "success",
  "empty",
  "loading",
  "error",
  "timeout",
  "invalid",
] as const;
export type MockScenario = (typeof scenarios)[number];
export const MOCK_SCENARIO: MockScenario = "success";
export const WRITE_SCENARIO: MockScenario | undefined = undefined;
export const MOCK_DELAY_MS = 500;
export interface Options {
  scenario?: MockScenario;
  delayMs?: number;
}

/** 模拟请求，失败或返回空响应时不会执行写入。 */
export async function request<T>(
  options: Options,
  run: (scenario: MockScenario) => T,
  write = false,
): Promise<T> {
  const mode = options.scenario ?? (write ? WRITE_SCENARIO : undefined) ?? MOCK_SCENARIO;
  const ms = mode === "loading" ? 4000 : mode === "timeout" ? 2500 : MOCK_DELAY_MS;
  await new Promise<void>((resolve) => setTimeout(resolve, options.delayMs ?? ms));
  if (mode === "timeout") throw new Error("请求超时，请重试。");
  if (mode === "error") throw new Error("网络连接失败，请重试。");
  if (write && mode === "empty") throw new Error("未收到提交结果，请重试。");
  if (mode === "invalid") throw new Error("数据缺少字段或格式有误。");
  try {
    return run(mode);
  } catch (error) {
    if (error instanceof z.ZodError) throw new Error("数据缺少字段或格式有误。");
    throw error;
  }
}
