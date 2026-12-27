import { StateCard } from "@/components/StateCard";
export function ErrorState({
  message,
  onRetry,
  title = "加载失败",
}: {
  message: string;
  onRetry: () => void;
  title?: string;
}) {
  return (
    <StateCard
      kind="error"
      title={title}
      description={message}
      actionLabel="重试"
      onAction={onRetry}
    />
  );
}
