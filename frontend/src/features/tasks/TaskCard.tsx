import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import type { HTMLAttributes } from 'react';
import { Badge, STATUS_LABELS } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Task } from '@/features/tasks/types';
import { cn } from '@/lib/utils';

type TaskCardProps = {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  draggable?: boolean;
  dragHandleProps?: HTMLAttributes<HTMLDivElement>;
};

function CardContent({
  task,
  onEdit,
  onDelete,
}: Pick<TaskCardProps, 'task' | 'onEdit' | 'onDelete'>) {
  return (
    <>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-white">{task.title}</h3>
          {task.description ? (
            <p className="mt-1 line-clamp-2 text-sm text-slate-400">{task.description}</p>
          ) : null}
        </div>
        <Badge variant={task.status}>{STATUS_LABELS[task.status]}</Badge>
      </div>

      {task.deadline ? (
        <div className="mb-4 flex items-center gap-2 text-xs text-slate-400">
          <CalendarDays className="h-3.5 w-3.5" />
          <span>{task.deadline}</span>
        </div>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(task)}>
          <Pencil className="h-4 w-4" />
          Edit
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(task)}>
          <Trash2 className="h-4 w-4 text-red-400" />
          Hapus
        </Button>
      </div>
    </>
  );
}

export function TaskCard({ task, onEdit, onDelete, draggable, dragHandleProps }: TaskCardProps) {
  const className = cn(
    'rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur',
    draggable && 'cursor-grab active:cursor-grabbing',
  );

  if (draggable) {
    return (
      <div className={className} {...dragHandleProps}>
        <CardContent task={task} onEdit={onEdit} onDelete={onDelete} />
      </div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={className}
    >
      <CardContent task={task} onEdit={onEdit} onDelete={onDelete} />
    </motion.div>
  );
}
