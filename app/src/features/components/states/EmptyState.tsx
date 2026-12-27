import { StateCard } from "@/components/StateCard";
export function EmptyState(props: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return <StateCard kind="empty" {...props} />;
}
