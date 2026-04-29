import { Link, useLocation, useNavigate } from "react-router-dom";
import { useBank } from "@/lib/bank-context";
import { LogOut, Shield, LayoutDashboard, ArrowLeftRight, FlaskConical, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/transfer", label: "Transfer", icon: ArrowLeftRight },
  { to: "/app/security", label: "Security", icon: Shield },
  { to: "/app/tests", label: "Test runner", icon: FlaskConical },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { session, logout } = useBank();
  const loc = useLocation();
  const nav = useNavigate();

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-card/40 backdrop-blur-xl px-5 py-7 gap-2">
        <Link to="/" className="flex items-center gap-2 mb-8 group">
          <div className="h-9 w-9 rounded-xl bg-gradient-mint shadow-glow grid place-items-center">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">SimpliBank</span>
        </Link>

        <nav className="flex flex-col gap-1">
          {links.map(({ to, label, icon: Icon }) => {
            const active = loc.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  active
                    ? "bg-primary/15 text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.3)]"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto glass rounded-xl p-4 flex flex-col gap-2">
          <div className="text-xs text-muted-foreground">Signed in as</div>
          <div className="font-semibold">@{session?.username}</div>
          <button
            onClick={() => { logout(); nav("/"); }}
            className="mt-1 flex items-center justify-center gap-2 text-sm py-2 rounded-lg bg-muted/60 hover:bg-muted text-foreground transition"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="md:hidden flex items-center justify-between px-5 py-4 border-b border-border bg-card/40 backdrop-blur-xl">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gradient-mint" />
            <span className="font-display font-bold">SimpliBank</span>
          </Link>
          <button
            onClick={() => { logout(); nav("/"); }}
            className="text-sm text-muted-foreground"
          >Sign out</button>
        </div>
        <div className="md:hidden flex gap-2 px-4 py-3 overflow-x-auto border-b border-border">
          {links.map(({ to, label }) => (
            <Link key={to} to={to}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs whitespace-nowrap border",
                loc.pathname === to ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground"
              )}
            >{label}</Link>
          ))}
        </div>
        {children}
      </main>
    </div>
  );
}
