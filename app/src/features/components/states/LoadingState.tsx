import { StateCard } from "@/components/StateCard";
export function LoadingState({ label }: { label: string }) {
  return (
    <StateCard
      kind="loading"
      title={label}
      description="正在整理数据，请稍候。"
      loadingDetail="连接较慢，稍后会显示结果。"
    />
  );
}
