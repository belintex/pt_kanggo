import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useAuth } from '@/features/auth/AuthContext';
import { parseApiError } from '@/lib/api-client';

const loginSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values);
      navigate('/', { replace: true });
    } catch (error) {
      const apiError = parseApiError(error);
      if (apiError.status === 401) {
        setServerError('Email atau password salah');
        return;
      }
      if (apiError.status === 500) {
        setServerError('Terjadi kesalahan server. Coba lagi nanti.');
        return;
      }
      setServerError(apiError.error || 'Terjadi kesalahan. Coba lagi nanti.');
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
          <h1 className="text-2xl font-bold text-fg">
            Selamat datang kembali
          </h1>
          <p className="mt-2 text-sm text-fg-muted">
            Masuk ke Taskflow untuk kelola tugasmu
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-200"
          >
            {serverError}
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email ? <p className="text-sm text-red-600 dark:text-red-400">{errors.email.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.password.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Masuk
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-fg-muted">
          Belum punya akun?{' '}
          <Link
            to="/register"
            className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-500 dark:hover:text-brand-100"
          >
            Daftar sekarang
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
