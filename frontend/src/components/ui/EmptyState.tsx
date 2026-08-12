import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center backdrop-blur dark:border-indigo-400/20 dark:bg-indigo-500/5">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600/15 text-brand-500">
        <Inbox className="h-7 w-7" />
      </div>
      <h3 className="text-lg font-semibold text-fg">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-sm text-sm text-fg-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
