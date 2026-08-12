import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import type { TaskStatus } from '@/features/tasks/types';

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
        <Select
          value={status}
          onValueChange={(value) => {
            const next = value as StatusFilter;
            if (next !== status) {
              onStatusChange(next);
            }
          }}
        >
          <SelectTrigger id="status-filter" aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua status</SelectItem>
            <SelectItem value="pending">Menunggu</SelectItem>
            <SelectItem value="in-progress">Berjalan</SelectItem>
            <SelectItem value="done">Selesai</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="search-filter">Cari tugas</Label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center text-fg-muted">
            <Search className="size-4 shrink-0" aria-hidden />
          </span>
          <Input
            id="search-filter"
            value={localSearch}
            placeholder="Cari berdasarkan judul..."
            className="pl-10"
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
