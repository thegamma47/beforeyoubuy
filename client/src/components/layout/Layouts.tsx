import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  Scale,
  TrendingDown,
  Zap,
  Repeat,
  ShoppingBag,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Logo, ThemeToggle } from '@/components/common/Shared';
import { Button } from '@/components/ui/primitives';
import { useAppStore } from '@/store/useAppStore';
import { authApi } from '@/services/api';
import { cn } from '@/lib/utils';

const TOOL_LINKS = [
  { to: '/simulator', label: 'Purchase Simulator', icon: Calculator },
  { to: '/compare/buy-vs-rent', label: 'Buy vs Rent', icon: Scale },
  { to: '/tools/depreciation', label: 'Depreciation', icon: TrendingDown },
  { to: '/tools/electricity', label: 'Electricity', icon: Zap },
  { to: '/tools/cost-per-use', label: 'Cost per Use', icon: Repeat },
];

const APP_LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/my-purchases', label: 'My Purchases', icon: ShoppingBag },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Logo />
            <nav className="hidden md:flex items-center gap-1">
              {TOOL_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-secondary hover:text-ink hover:bg-subtle'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Button asChild size="sm">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/simulator">Simulate a purchase</Link>
                </Button>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-line bg-surface px-4 py-3 space-y-1">
            {TOOL_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-secondary hover:bg-subtle hover:text-ink"
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 mt-2 border-t border-line flex gap-2">
              {user ? (
                <Button asChild className="w-full" size="sm">
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    Go to Dashboard
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="outline" className="flex-1" size="sm">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      Sign in
                    </Link>
                  </Button>
                  <Button asChild className="flex-1" size="sm">
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      Create account
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-surface mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <Logo />
            <p className="text-sm text-ink-secondary max-w-sm leading-relaxed">
              Don't just calculate what you pay today. Calculate what owning it will cost tomorrow.
            </p>
            <p className="text-xs text-ink-muted">
              Deterministic financial projections in INR (₹). Calculations reflect your inputs and
              stated assumptions, not financial advice.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-ink mb-3">Calculators</h4>
            <ul className="space-y-2 text-sm text-ink-secondary">
              {TOOL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-ink transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-ink mb-3">Workspace</h4>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li>
                <Link to="/dashboard" className="hover:text-ink transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/my-purchases" className="hover:text-ink transition-colors">
                  Real Expense Tracker
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ink transition-colors">
                  Create free account
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line py-4 px-4 sm:px-6 text-center text-xs text-ink-muted">
          © {new Date().getFullYear()} BeforeYouBuy. Built for clearer consumer decisions in India.
        </div>
      </footer>
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, setUser } = useAppStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await authApi.logout();
      setUser(null);
      toast.success('Signed out');
      navigate('/');
    } catch {
      toast.error('Could not sign out');
    }
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-4 border-b border-line">
        <Logo />
        <button
          className="lg:hidden p-1.5 rounded-md text-ink-muted hover:text-ink"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3">
        <Button asChild className="w-full justify-start" size="sm">
          <Link to="/simulator" onClick={() => setSidebarOpen(false)}>
            <Plus className="h-4 w-4" />
            New simulation
          </Link>
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-5">
        <div>
          <p className="px-2.5 mb-1.5 text-[11px] font-medium text-ink-muted">Overview</p>
          <div className="space-y-0.5">
            {APP_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:text-ink hover:bg-subtle'
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>

        <div>
          <p className="px-2.5 mb-1.5 text-[11px] font-medium text-ink-muted">Decision Tools</p>
          <div className="space-y-0.5">
            {TOOL_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:text-ink hover:bg-subtle'
                  )
                }
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      </nav>

      <div className="border-t border-line p-3 space-y-2">
        {user ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link to="/login">Sign in to save data</Link>
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col border-r border-line bg-surface">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-surface border-r border-line">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1.5 rounded-md border border-line text-ink-secondary hover:text-ink"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="lg:hidden">
              <Logo compact />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-7">{children}</main>
      </div>
    </div>
  );
}
