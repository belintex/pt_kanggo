import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import type { TaskStatus } from '@/features/tasks/types';
import { cn } from '@/lib/utils';

type StatusFilter = TaskStatus | 'all';

type TaskFiltersProps = {
  status: StatusFilter;
  search: string;
  onStatusChange: (status: StatusFilter) => void;
  onSearchChange: (search: string) => void;
};

export function TaskFilters({
  status,
  search,
  onStatusChange,
  onSearchChange,
}: TaskFiltersProps) {
  const [localSearch, setLocalSearch] = useState(search);
  const onSearchChangeRef = useRef(onSearchChange);

  useEffect(() => {
    onSearchChangeRef.current = onSearchChange;
  }, [onSearchChange]);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localSearch !== search) {
        onSearchChangeRef.current(localSearch);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [localSearch, search]);

  return (
    <div className="grid gap-4 md:grid-cols-[220px_1fr]">
      <div className="space-y-2">
        <Label htmlFor="status-filter">Status</Label>
        <select
          id="status-filter"
          value={status}
          onChange={(event) => {
            const next = event.target.value as StatusFilter;
            if (next !== status) {
              onStatusChange(next);
            }
          }}
          className={cn(
            'flex h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm backdrop-blur',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
          )}
        >
          <option value="all">Semua status</option>
          <option value="pending">Menunggu</option>
          <option value="in-progress">Berjalan</option>
          <option value="done">Selesai</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="search-filter">Cari tugas</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="search-filter"
            value={localSearch}
            placeholder="Cari berdasarkan judul..."
            className="pl-9"
            onChange={(event) => setLocalSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && localSearch.trim() === '') {
                event.preventDefault();
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}

export type { StatusFilter };
