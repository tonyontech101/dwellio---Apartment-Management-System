import React from 'react';

interface EmptyStateProps {
  message: string;
  action?: React.ReactNode;
}

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--border-control)] bg-[var(--bg-canvas)] px-4 py-6 text-center">
      <p className="text-[13px] text-[var(--text-secondary)]">{message}</p>
      {action}
    </div>
  );
}
