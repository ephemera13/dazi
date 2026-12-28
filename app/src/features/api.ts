import { z } from "zod";
import { apiRequest, ApiError } from "@/lib/api-client";

/** 复用 A 的 HTTP 封装，在 D 边界校验 B v1.1 成功信封并隐藏原始错误。 */
export async function requestData<T extends z.ZodType>(
  path: string,
  schema: T,
  body?: unknown,
): Promise<z.output<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await apiRequest("/api/v1/" + path, {
      method: body === undefined ? "GET" : "POST",
      body,
      signal: controller.signal,
      schema: z.object({
        data: z.unknown(),
        meta: z.object({
          source: z.literal("mock"),
          version: z.string().regex(/^v1\.\d+$/),
          algorithm_version: z.string().min(1),
          generated_at: z.iso.datetime({ offset: true }),
        }),
      }),
    });
    return schema.parse(response.data);
  } catch (error) {
    if (controller.signal.aborted) throw new Error("请求超时，请重试。");
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      throw new Error("数据缺少字段或格式有误。");
    if (error instanceof ApiError) {
      if (error.status === 409) throw error;
      const messages: Record<number, string> = {
        400: "请求参数有误。",
        401: "请重新确认账号。",
        404: "找不到演示账号或接口。",
        422: "反馈字段格式有误。",
      };
      throw new Error(messages[error.status] ?? "服务暂时不可用，请重试。");
    }
    throw new Error("网络连接失败，请重试。");
  } finally {
    clearTimeout(timer);
  }
}
