import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'flex min-h-[96px] w-full rounded-xl border border-border bg-surface-muted px-3 py-2 text-sm text-fg backdrop-blur',
        'placeholder:text-fg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'dark:border-indigo-400/15 dark:bg-slate-800/60',
        className,
      )}
      {...props}
    />
  );
}
