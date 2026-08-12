import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { TaskCard } from '@/features/tasks/TaskCard';
import { TaskCardSkeleton } from '@/features/tasks/TaskSkeletons';
import {
  flattenInfiniteTasks,
  lastPageMeta,
  useInfiniteTasksByStatus,
} from '@/features/tasks/hooks';
import { useLoadMoreOnScroll } from '@/features/tasks/useLoadMoreOnScroll';
import { TASK_STATUSES, type Task, type TaskStatus } from '@/features/tasks/types';
import { cn } from '@/lib/utils';

type TaskBoardProps = {
  search?: string;
  statusFilter?: TaskStatus | 'all';
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

const COLUMN_LABELS: Record<TaskStatus, string> = {
  pending: 'Menunggu',
  'in-progress': 'Berjalan',
  done: 'Selesai',
};

const COLUMN_SURFACES: Record<TaskStatus, string> = {
  pending:
    'border-amber-200/70 bg-amber-50/80 dark:border-amber-400/25 dark:bg-amber-500/10',
  'in-progress':
    'border-sky-200/70 bg-sky-50/80 dark:border-sky-400/25 dark:bg-sky-500/10',
  done:
    'border-emerald-200/70 bg-emerald-50/80 dark:border-emerald-400/25 dark:bg-emerald-500/10',
};

const TAB_ACTIVE: Record<TaskStatus, string> = {
  pending: 'bg-amber-500 text-white',
  'in-progress': 'bg-sky-500 text-white',
  done: 'bg-emerald-500 text-white',
};

function SortableTaskCard({
  task,
  onEdit,
  onDelete,
}: {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskCard
        task={task}
        onEdit={onEdit}
        onDelete={onDelete}
        draggable
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function BoardColumn({
  status,
  search,
  enabled,
  onEdit,
  onDelete,
  onTasksChange,
}: {
  status: TaskStatus;
  search?: string;
  enabled: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onTasksChange?: (status: TaskStatus, tasks: Task[]) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteTasksByStatus(status, { search: search || undefined }, enabled);

  const tasks = flattenInfiniteTasks(data);
  const meta = lastPageMeta(data);

  useLoadMoreOnScroll({
    rootRef: scrollRef,
    sentinelRef,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    fetchNextPage: () => {
      void fetchNextPage();
    },
    enabled: enabled && !isLoading,
  });

  useEffect(() => {
    onTasksChange?.(status, tasks);
  }, [onTasksChange, status, tasks]);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[420px] flex-col rounded-2xl border p-4 backdrop-blur',
        COLUMN_SURFACES[status],
        isOver && 'ring-2 ring-brand-500/40',
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-fg">{COLUMN_LABELS[status]}</h3>
        <Badge variant={status}>{meta?.total ?? tasks.length}</Badge>
      </div>

      <div ref={scrollRef} className="max-h-[60vh] flex-1 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <TaskCardSkeleton key={index} />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <p className="py-8 text-center text-sm text-fg-muted">Tidak ada tugas</p>
        ) : (
          <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-3">
              {tasks.map((task) => (
                <SortableTaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
              ))}
              {isFetchingNextPage ? (
                <>
                  <TaskCardSkeleton />
                  <TaskCardSkeleton />
                </>
              ) : null}
            </div>
          </SortableContext>
        )}
        <div ref={sentinelRef} className="h-1 w-full shrink-0" aria-hidden />
      </div>
    </div>
  );
}

function MobileBoardColumn({
  status,
  search,
  enabled,
  onEdit,
  onDelete,
}: {
  status: TaskStatus;
  search?: string;
  enabled: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteTasksByStatus(status, { search: search || undefined }, enabled);

  const tasks = flattenInfiniteTasks(data);
  const meta = lastPageMeta(data);

  useLoadMoreOnScroll({
    rootRef: scrollRef,
    sentinelRef,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    fetchNextPage: () => {
      void fetchNextPage();
    },
    enabled: enabled && !isLoading,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!tasks.length) {
    return (
      <EmptyState
        title={`Belum ada tugas ${COLUMN_LABELS[status].toLowerCase()}`}
        description="Tugas dengan status ini akan muncul di sini."
      />
    );
  }

  return (
    <div ref={scrollRef} className="max-h-[70vh] space-y-3 overflow-y-auto">
      <p className="text-xs text-fg-muted">{meta?.total ?? tasks.length} tugas</p>
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
      ))}
      {isFetchingNextPage ? (
        <>
          <TaskCardSkeleton />
          <TaskCardSkeleton />
        </>
      ) : null}
      <div ref={sentinelRef} className="h-1 w-full shrink-0" aria-hidden />
    </div>
  );
}

export function TaskBoard({
  search,
  statusFilter = 'all',
  onStatusChange,
  onEdit,
  onDelete,
}: TaskBoardProps) {
  const [activeTab, setActiveTab] = useState<TaskStatus>('pending');
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const tasksByStatusRef = useRef<Record<TaskStatus, Task[]>>({
    pending: [],
    'in-progress': [],
    done: [],
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const visibleStatuses = useMemo(() => {
    if (statusFilter === 'all') return [...TASK_STATUSES];
    return TASK_STATUSES.filter((status) => status === statusFilter);
  }, [statusFilter]);

  const handleTasksChange = useCallback((status: TaskStatus, columnTasks: Task[]) => {
    tasksByStatusRef.current[status] = columnTasks;
  }, []);

  const allLoadedTasks = () =>
    TASK_STATUSES.flatMap((status) => tasksByStatusRef.current[status] ?? []);

  const handleDragStart = (event: DragStartEvent) => {
    const task = allLoadedTasks().find((item) => item.id === event.active.id);
    setActiveTask(task ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const taskId = String(event.active.id);
    const overId = event.over?.id;
    if (!overId) return;

    const loaded = allLoadedTasks();
    const nextStatus = TASK_STATUSES.includes(overId as TaskStatus)
      ? (overId as TaskStatus)
      : loaded.find((task) => task.id === overId)?.status;

    if (!nextStatus) return;

    const task = loaded.find((item) => item.id === taskId);
    if (!task || task.status === nextStatus) return;

    onStatusChange(taskId, nextStatus);
  };

  const effectiveMobileTab =
    statusFilter === 'all'
      ? activeTab
      : statusFilter;

  return (
    <>
      <div className="md:hidden">
        {statusFilter === 'all' ? (
          <div className="mb-4 flex gap-2 overflow-x-auto">
            {TASK_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setActiveTab(status)}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap',
                  activeTab === status
                    ? TAB_ACTIVE[status]
                    : 'bg-surface-muted text-fg-muted dark:bg-slate-800/70 dark:text-slate-300',
                )}
              >
                {COLUMN_LABELS[status]}
              </button>
            ))}
          </div>
        ) : null}
        <MobileBoardColumn
          status={effectiveMobileTab}
          search={search}
          enabled
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div
          className={cn(
            'hidden gap-4 md:grid',
            visibleStatuses.length === 1 ? 'md:grid-cols-1' : 'md:grid-cols-3',
          )}
        >
          {visibleStatuses.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              search={search}
              enabled
              onEdit={onEdit}
              onDelete={onDelete}
              onTasksChange={handleTasksChange}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? (
            <TaskCard task={activeTask} onEdit={onEdit} onDelete={onDelete} draggable />
          ) : null}
        </DragOverlay>
      </DndContext>
    </>
  );
}
