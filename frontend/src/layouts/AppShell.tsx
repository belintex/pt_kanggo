import { CheckSquare, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';

export function AppShell() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-surface-elevated/90 backdrop-blur-xl md:flex md:flex-col dark:border-indigo-400/15 dark:bg-slate-950/80">
        <div className="flex items-center gap-3 border-b border-border px-6 py-5 dark:border-indigo-400/15">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600/20 text-brand-500">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-fg">Taskflow</p>
            <p className="text-xs text-fg-muted">Task Management</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cn(
                'flex items-center rounded-xl px-4 py-3 text-sm font-medium transition',
                isActive
                  ? 'bg-brand-600/20 text-brand-700 dark:text-brand-100'
                  : 'text-fg-muted hover:bg-sky-50 hover:text-fg dark:text-slate-300 dark:hover:bg-indigo-500/10 dark:hover:text-white',
              )
            }
          >
            Tugas
          </NavLink>
        </nav>

        <div className="border-t border-border p-4 dark:border-indigo-400/15">
          <div className="mb-3 rounded-xl border border-border bg-sky-50/70 px-4 py-3 dark:border-indigo-400/15 dark:bg-indigo-500/10">
            <p className="truncate text-sm font-medium text-fg">{user?.name}</p>
            <p className="truncate text-xs text-fg-muted">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="dangerSoft"
              className="flex-1"
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </Button>
          </div>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface-elevated/90 px-4 py-3 backdrop-blur-xl md:hidden dark:border-indigo-400/15 dark:bg-slate-950/80">
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="icon" onClick={() => setMobileOpen((v) => !v)}>
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-bold text-fg">Taskflow</span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              type="button"
              variant="dangerSoft"
              size="icon"
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </header>

        {mobileOpen ? (
          <div className="border-b border-border bg-surface-elevated/95 p-4 md:hidden dark:border-indigo-400/15 dark:bg-slate-950/90">
            <p className="text-sm font-medium text-fg">{user?.name}</p>
            <p className="text-xs text-fg-muted">{user?.email}</p>
          </div>
        ) : null}

        <main>
          <Outlet />
        </main>
      </div>

      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keluar dari akun?</DialogTitle>
            <DialogDescription>
              Sesi Anda akan berakhir dan Anda perlu masuk kembali untuk melanjutkan.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setLogoutOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setLogoutOpen(false);
                void logout();
              }}
            >
              Keluar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
