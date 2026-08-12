import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { TASK_STATUSES, type CreateTaskPayload, type Task } from '@/features/tasks/types';
import { parseApiError } from '@/lib/api-client';

const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi').max(255, 'Judul maksimal 255 karakter'),
  description: z.string().optional(),
  status: z.enum(TASK_STATUSES),
  deadline: z
    .string()
    .optional()
    .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Format deadline YYYY-MM-DD'),
});

type TaskFormValues = z.infer<typeof taskFormSchema>;

type TaskFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  onSubmit: (payload: CreateTaskPayload) => Promise<void>;
};

export function TaskFormDialog({ open, onOpenChange, task, onSubmit }: TaskFormDialogProps) {
  const mode = task ? 'edit' : 'create';

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'pending',
      deadline: '',
    },
  });

  const statusValue = watch('status');

  useEffect(() => {
    if (open) {
      reset({
        title: task?.title ?? '',
        description: task?.description ?? '',
        status: task?.status ?? 'pending',
        deadline: task?.deadline ?? '',
      });
    }
  }, [open, task, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description?.trim() || null,
        status: values.status,
        deadline: values.deadline || null,
      });
      onOpenChange(false);
    } catch (error) {
      const apiError = parseApiError(error);
      if (apiError.status === 422 && apiError.details?.issues) {
        for (const issue of apiError.details.issues) {
          const field = issue.field as keyof TaskFormValues;
          setError(field, { message: issue.message });
        }
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Tugas Baru' : 'Edit Tugas'}</DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Buat tugas baru untuk timmu.'
              : 'Perbarui detail tugas yang dipilih.'}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={submit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="task-title">Judul</Label>
            <Input id="task-title" {...register('title')} />
            {errors.title ? (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">Deskripsi</Label>
            <Textarea id="task-description" {...register('description')} />
            {errors.description ? (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={statusValue}
                onValueChange={(value) => setValue('status', value as TaskFormValues['status'])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Menunggu</SelectItem>
                  <SelectItem value="in-progress">Berjalan</SelectItem>
                  <SelectItem value="done">Selesai</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-deadline">Deadline</Label>
              <Input id="task-deadline" type="date" {...register('deadline')} />
              {errors.deadline ? (
                <p className="text-sm text-red-600 dark:text-red-400">{errors.deadline.message}</p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {mode === 'create' ? 'Buat Tugas' : 'Simpan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
