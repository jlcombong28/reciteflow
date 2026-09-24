import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Library, Settings2, Radio, FileBarChart, ChevronsLeft, ChevronsRight, Settings as SettingsIcon, ClipboardCheck, ShieldCheck } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { usePermissions } from '@/lib/permissions';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/session-setup', label: 'New Session', icon: Settings2 },
  { to: '/live', label: 'Live Stage', icon: Radio, live: true },
  { to: '/question-bank', label: 'Question Bank', icon: Library },
  { to: '/trainers', label: 'Trainers', icon: Users },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
  { to: '/test-simulator', label: 'Test Simulator', icon: ClipboardCheck },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const isLive = pathname.startsWith('/live');
  const [collapsed, setCollapsed] = useLocalStorage('rf-sidebar-collapsed', false);
  const { activeLabel, isSuperAdmin } = usePermissions();

  // Fullscreen on the Live Stage — no sidebar, no top bar.
  if (isLive) {
    return (
      <div className="min-h-screen">
        <main className="w-full">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-9">{children}</div>
        </main>
      </div>
    );
  }

  const sideWidth = collapsed ? 'w-[76px]' : 'w-60';
  const mainPad = collapsed ? 'md:pl-[76px]' : 'md:pl-60';

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar (collapsible) */}
      <aside className={`hidden md:flex flex-col fixed inset-y-0 left-0 ${sideWidth} glass border-r border-foreground/10 z-30 transition-[width] duration-200`}>
        <div className={`pt-7 pb-6 ${collapsed ? 'px-4 flex justify-center' : 'px-6'}`}>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-accent2 flex items-center justify-center shadow-lg glow-primary shrink-0">
              <Radio className="h-5 w-5 text-primary-foreground" />
            </div>
            {!collapsed && (
              <div>
                <p className="font-display font-bold text-lg leading-none tracking-tight">Recite<span className="text-gradient">Flow</span></p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1">Live Drill Hub</p>
              </div>
            )}
          </div>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${collapsed ? 'justify-center' : ''} ${
                  isActive
                    ? 'bg-foreground/10 text-foreground shadow-inner'
                    : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5'
                }`
              }
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 space-y-3">
          <div className={`flex items-center gap-2 rounded-xl glass px-3 py-2 text-xs ${collapsed ? 'justify-center' : ''}`}>
            <ShieldCheck className={`h-3.5 w-3.5 shrink-0 ${isSuperAdmin ? 'text-primary' : 'text-muted-foreground'}`} />
            {!collapsed && <span className="font-medium truncate">{activeLabel}</span>}
          </div>
          <ThemeToggle className="w-full justify-center" showLabel={!collapsed} />
          {!collapsed && (
            <div className="glass rounded-xl p-3 text-[11px] text-muted-foreground leading-relaxed">
              <p className="text-foreground font-semibold mb-1">Hotkeys</p>
              <p><kbd className="text-primary">1</kbd> Reveal \u00b7 <kbd className="text-accent2">C</kbd> Correct</p>
              <p><kbd className="text-destructive">X</kbd> Wrong \u00b7 <kbd className="text-yellow-300">P</kbd> Pass</p>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-foreground/10 transition"
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> Collapse</>}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 glass border-b border-foreground/10">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary to-accent2 flex items-center justify-center">
              <Radio className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold tracking-tight">Recite<span className="text-gradient">Flow</span></span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${isSuperAdmin ? 'bg-primary/15 text-primary' : 'bg-foreground/10 text-muted-foreground'}`}>
              <ShieldCheck className="h-3 w-3" /> {activeLabel}
            </span>
            <ThemeToggle showLabel={false} />
          </div>
        </div>
        <nav className="flex gap-1 px-2 pb-2 overflow-x-auto">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all ${
                  isActive ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'
                }`
              }
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className={mainPad}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-9">{children}</div>
      </main>
    </div>
  );
}