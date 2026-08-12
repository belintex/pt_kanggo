import { motion } from 'framer-motion';
import { CheckCircle2, CircleDashed, Loader, ListTodo } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import type { TaskStats } from '@/features/tasks/types';

type StatsCardsProps = {
  stats?: TaskStats;
  loading?: boolean;
};

const cards = [
  { key: 'total', label: 'Total', icon: ListTodo, color: 'text-brand-500' },
  { key: 'pending', label: 'Menunggu', icon: CircleDashed, color: 'text-amber-400' },
  { key: 'in-progress', label: 'Berjalan', icon: Loader, color: 'text-sky-400' },
  { key: 'done', label: 'Selesai', icon: CheckCircle2, color: 'text-emerald-400' },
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
            className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">{card.label}</p>
                <p className="mt-2 text-3xl font-bold text-white">{value}</p>
              </div>
              <div className={`rounded-xl bg-white/5 p-3 ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
