import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-sky-100/80 dark:bg-slate-800/80', className)}
    />
  );
}
