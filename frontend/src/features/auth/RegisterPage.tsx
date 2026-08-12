import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useAuth } from '@/features/auth/AuthContext';
import { parseApiError } from '@/lib/api-client';

const registerSchema = z
  .object({
    name: z.string().min(1, 'Nama wajib diisi'),
    email: z.string().email('Email tidak valid'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerUser } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      navigate('/', { replace: true });
    } catch (error) {
      const apiError = parseApiError(error);
      if (apiError.status === 409) {
        setError('email', { message: 'Email sudah terdaftar' });
        return;
      }
      if (apiError.status === 422 && apiError.details?.issues) {
        for (const issue of apiError.details.issues) {
          const field = issue.field as keyof RegisterForm;
          if (field in values) {
            setError(field, { message: issue.message });
          }
        }
        return;
      }
      setError('email', { message: apiError.error || 'Registrasi gagal' });
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl border border-border bg-surface-elevated p-8 shadow-2xl backdrop-blur-xl dark:border-indigo-400/25 dark:bg-slate-900/95"
      >
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-fg">Buat akun Taskflow</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Mulai kelola tugas dengan lebih rapi
          </p>
        </div>

        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Nama</Label>
            <Input id="name" autoComplete="name" {...register('name')} />
            {errors.name ? <p className="text-sm text-red-600 dark:text-red-400">{errors.name.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email ? <p className="text-sm text-red-600 dark:text-red-400">{errors.email.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password ? (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Daftar
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-fg-muted">
          Sudah punya akun?{' '}
          <Link
            to="/login"
            className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-500 dark:hover:text-brand-100"
          >
            Masuk
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
