import { motion } from 'framer-motion';
import { CheckCircle2, CircleDashed, Loader, ListTodo } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import type { TaskStats } from '@/features/tasks/types';

type StatsCardsProps = {
  stats?: TaskStats;
  loading?: boolean;
};

const cards = [
  {
    key: 'total',
    label: 'Total',
    icon: ListTodo,
    color: 'text-brand-600 dark:text-brand-400',
    surface:
      'border-indigo-200/70 bg-indigo-50/90 dark:border-indigo-400/25 dark:bg-indigo-500/10',
    iconBg: 'bg-indigo-100/80 dark:bg-indigo-500/20',
  },
  {
    key: 'pending',
    label: 'Menunggu',
    icon: CircleDashed,
    color: 'text-amber-600 dark:text-amber-400',
    surface:
      'border-amber-200/70 bg-amber-50/90 dark:border-amber-400/25 dark:bg-amber-500/10',
    iconBg: 'bg-amber-100/80 dark:bg-amber-500/20',
  },
  {
    key: 'in-progress',
    label: 'Berjalan',
    icon: Loader,
    color: 'text-sky-600 dark:text-sky-400',
    surface: 'border-sky-200/70 bg-sky-50/90 dark:border-sky-400/25 dark:bg-sky-500/10',
    iconBg: 'bg-sky-100/80 dark:bg-sky-500/20',
  },
  {
    key: 'done',
    label: 'Selesai',
    icon: CheckCircle2,
    color: 'text-emerald-600 dark:text-emerald-400',
    surface:
      'border-emerald-200/70 bg-emerald-50/90 dark:border-emerald-400/25 dark:bg-emerald-500/10',
    iconBg: 'bg-emerald-100/80 dark:bg-emerald-500/20',
  },
] as const;

export function StatsCards({ stats, loading }: StatsCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Skeleton key={card.key} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        const value = stats?.[card.key] ?? 0;
        return (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`rounded-2xl border p-5 backdrop-blur ${card.surface}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-fg-muted">{card.label}</p>
                <p className="mt-2 text-3xl font-bold text-fg">{value}</p>
              </div>
              <div className={`rounded-xl p-3 ${card.iconBg} ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
