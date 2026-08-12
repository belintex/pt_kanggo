import { CheckSquare, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';

export function AppShell() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 bg-slate-950/60 backdrop-blur-xl md:flex md:flex-col">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600/20 text-brand-500">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-white">Taskflow</p>
            <p className="text-xs text-slate-400">Task Management</p>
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
                  ? 'bg-brand-600/20 text-brand-100'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white',
              )
            }
          >
            Tugas
          </NavLink>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/5 px-4 py-3">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button type="button" variant="secondary" className="flex-1" onClick={() => void logout()}>
              <LogOut className="h-4 w-4" />
              Keluar
            </Button>
          </div>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-slate-950/60 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="icon" onClick={() => setMobileOpen((v) => !v)}>
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-bold text-white">Taskflow</span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button type="button" variant="ghost" size="icon" onClick={() => void logout()}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </header>

        {mobileOpen ? (
          <div className="border-b border-white/10 bg-slate-950/80 p-4 md:hidden">
            <p className="text-sm font-medium text-white">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
        ) : null}

        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
