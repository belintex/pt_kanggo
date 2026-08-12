import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', {
  variants: {
    variant: {
      pending:
        'bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300',
      'in-progress':
        'bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/30 dark:text-sky-300',
      done:
        'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300',
      default:
        'bg-surface-muted text-fg-muted ring-1 ring-border dark:bg-slate-800/80 dark:text-slate-300 dark:ring-indigo-400/15',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}

export const STATUS_LABELS: Record<'pending' | 'in-progress' | 'done', string> = {
  pending: 'Menunggu',
  'in-progress': 'Berjalan',
  done: 'Selesai',
};
