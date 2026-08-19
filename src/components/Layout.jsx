import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Library, Settings2, Radio, FileBarChart } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/session-setup', label: 'New Session', icon: Settings2 },
  { to: '/live', label: 'Live Stage', icon: Radio, live: true },
  { to: '/question-bank', label: 'Question Bank', icon: Library },
  { to: '/trainers', label: 'Trainers', icon: Users },
  { to: '/reports', label: 'Reports', icon: FileBarChart },
];

export default function Layout({ children }) {
  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 w-60 glass border-r border-foreground/10 z-30">
        <div className="px-6 pt-7 pb-6">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-accent2 flex items-center justify-center shadow-lg glow-primary">
              <Radio className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <p className="font-display font-bold text-lg leading-none tracking-tight">Recite<span className="text-gradient">Flow</span></p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1">Live Drill Hub</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-foreground/10 text-foreground shadow-inner'
                    : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5'
                }`
              }
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 space-y-3">
          <ThemeToggle className="w-full justify-center" />
          <div className="glass rounded-xl p-3 text-[11px] text-muted-foreground leading-relaxed">
            <p className="text-foreground font-semibold mb-1">Hotkeys</p>
            <p><kbd className="text-primary">1</kbd> Reveal \u00b7 <kbd className="text-accent2">C</kbd> Correct</p>
            <p><kbd className="text-destructive">X</kbd> Wrong \u00b7 <kbd className="text-yellow-300">P</kbd> Pass</p>
          </div>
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
          <ThemeToggle showLabel={false} />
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

      <main className="md:pl-60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-9">{children}</div>
      </main>
    </div>
  );
}