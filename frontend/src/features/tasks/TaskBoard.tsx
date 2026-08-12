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
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { TaskCard } from '@/features/tasks/TaskCard';
import { TASK_STATUSES, type Task, type TaskStatus } from '@/features/tasks/types';
import { cn } from '@/lib/utils';

type TaskBoardProps = {
  tasks: Task[];
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
};

const COLUMN_LABELS: Record<TaskStatus, string> = {
  pending: 'Menunggu',
  'in-progress': 'Berjalan',
  done: 'Selesai',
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
  tasks,
  onEdit,
  onDelete,
}: {
  status: TaskStatus;
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[420px] flex-col rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur',
        isOver && 'ring-2 ring-brand-500/40',
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-white">{COLUMN_LABELS[status]}</h3>
        <Badge variant={status}>{tasks.length}</Badge>
      </div>
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-3">
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

export function TaskBoard({ tasks, onStatusChange, onEdit, onDelete }: TaskBoardProps) {
  const [activeTab, setActiveTab] = useState<TaskStatus>('pending');
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const grouped = useMemo(() => {
    return TASK_STATUSES.reduce(
      (acc, status) => {
        acc[status] = tasks.filter((task) => task.status === status);
        return acc;
      },
      {} as Record<TaskStatus, Task[]>,
    );
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((item) => item.id === event.active.id);
    setActiveTask(task ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const taskId = String(event.active.id);
    const overId = event.over?.id;
    if (!overId) return;

    const nextStatus = TASK_STATUSES.includes(overId as TaskStatus)
      ? (overId as TaskStatus)
      : tasks.find((task) => task.id === overId)?.status;

    if (!nextStatus) return;

    const task = tasks.find((item) => item.id === taskId);
    if (!task || task.status === nextStatus) return;

    onStatusChange(taskId, nextStatus);
  };

  const noopEdit = onEdit;
  const noopDelete = onDelete;

  return (
    <>
      <div className="md:hidden">
        <div className="mb-4 flex gap-2 overflow-x-auto">
          {TASK_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setActiveTab(status)}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap',
                activeTab === status
                  ? 'bg-brand-600 text-white'
                  : 'bg-white/10 text-slate-300',
              )}
            >
              {COLUMN_LABELS[status]} ({grouped[status].length})
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {grouped[activeTab].map((task) => (
            <TaskCard key={task.id} task={task} onEdit={noopEdit} onDelete={noopDelete} />
          ))}
        </div>
      </div>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="hidden gap-4 md:grid md:grid-cols-3">
          {TASK_STATUSES.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              tasks={grouped[status]}
              onEdit={noopEdit}
              onDelete={noopDelete}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? (
            <TaskCard task={activeTask} onEdit={noopEdit} onDelete={noopDelete} draggable />
          ) : null}
        </DragOverlay>
      </DndContext>
    </>
  );
}
