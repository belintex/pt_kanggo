import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', {
  variants: {
    variant: {
      pending: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30',
      'in-progress': 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30',
      done: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30',
      default: 'bg-white/10 text-slate-300 ring-1 ring-white/10',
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
