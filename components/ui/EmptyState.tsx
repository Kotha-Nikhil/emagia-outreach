import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-6 opacity-40">
        <circle cx="60" cy="60" r="50" stroke="var(--border-default)" strokeWidth="2" strokeDasharray="8 4" />
        <circle cx="60" cy="60" r="20" stroke="var(--accent-primary)" strokeWidth="2" />
        <line x1="74" y1="74" x2="95" y2="95" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <h3 style={{ color: "var(--text-primary)" }} className="text-lg font-semibold mb-2">{title}</h3>
      <p style={{ color: "var(--text-secondary)" }} className="text-sm text-center max-w-sm mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>{actionLabel}</Button>
      )}
    </div>
  );
}
