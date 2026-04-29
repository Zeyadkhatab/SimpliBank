import { Link } from "react-router-dom";
import { Sparkles, ShieldCheck, Zap, ArrowRight, FlaskConical, Lock } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* nav */}
      <header className="relative z-20 flex items-center justify-between px-6 md:px-12 py-6">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-mint shadow-glow grid place-items-center">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">SimpliBank</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-foreground transition">Features</a>
          <a href="#security" className="hover:text-foreground transition">Security</a>
          <a href="#tests" className="hover:text-foreground transition">QA</a>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">Sign in</Link>
          <Link to="/register"
            className="text-sm font-semibold px-4 py-2 rounded-full bg-primary text-primary-foreground hover:shadow-glow transition-all">
            Get started
          </Link>
        </div>
      </header>

      {/* hero */}
      <section className="relative z-10 px-6 md:px-12 pt-12 pb-32 max-w-7xl mx-auto">
        <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none -z-10" />
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs font-medium text-primary mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Ready for production · 41 tests passing
            </div>
            <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05] tracking-tight">
              Banking that <br/>
              <span className="text-gradient-hero">just works.</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-md">
              Open an account, move money instantly, and watch every safeguard fire in real
              time — built around the SimpliBank QA test suite.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link to="/register"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-hero text-primary-foreground font-semibold shadow-elevated hover:scale-[1.02] transition-transform">
                Open an account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full glass font-semibold hover:bg-muted/60 transition">
                Try the demo
              </Link>
            </div>
            <div className="mt-6 text-xs text-muted-foreground font-mono">
              demo · alice / alicepass1
            </div>
          </div>

          {/* hero card */}
          <div className="relative animate-fade-up" style={{ animationDelay: "0.15s" }}>
            <div className="absolute -inset-8 bg-gradient-hero opacity-20 blur-3xl rounded-full" />
            <div className="relative rounded-3xl bg-gradient-card p-1 shadow-elevated">
              <div className="rounded-[22px] bg-card p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">Total balance</div>
                    <div className="font-display text-4xl font-bold mt-1">$ 24,309.20</div>
                  </div>
                  <div className="h-12 w-12 rounded-2xl bg-gradient-mint grid place-items-center animate-pulse-glow">
                    <Zap className="h-6 w-6 text-primary-foreground" />
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    ["Send", "—"],
                    ["Receive", "+"],
                    ["Top-up", "↑"],
                  ].map(([l, s]) => (
                    <div key={l} className="rounded-xl bg-muted/40 hover:bg-muted/60 transition py-3 text-center cursor-pointer">
                      <div className="text-lg font-semibold">{s}</div>
                      <div className="text-xs text-muted-foreground">{l}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 space-y-3">
                  {[
                    { who: "Bob", amt: "+ $ 400.00", color: "text-primary" },
                    { who: "Coffee Co.", amt: "− $ 4.80", color: "text-foreground" },
                    { who: "Charlie", amt: "+ $ 1,200.00", color: "text-primary" },
                  ].map((r, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-gradient-accent grid place-items-center text-xs font-bold text-primary-foreground">
                          {r.who[0]}
                        </div>
                        <div>
                          <div className="font-medium">{r.who}</div>
                          <div className="text-xs text-muted-foreground">Transfer · today</div>
                        </div>
                      </div>
                      <div className={`font-mono font-semibold ${r.color}`}>{r.amt}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* features */}
      <section id="features" className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-3 gap-5">
          {[
            { icon: Zap, title: "Instant transfers", body: "Move funds between SimpliBank users in milliseconds, with full transaction history." },
            { icon: ShieldCheck, title: "Hashed by default", body: "SHA-256 password hashing, brute-force lockout after 5 failed attempts, single-use sessions." },
            { icon: FlaskConical, title: "Tested top to bottom", body: "Unit, integration, system, security and performance tests — all green, all in your dashboard." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl glass p-6 hover:shadow-glow transition-all">
              <div className="h-11 w-11 rounded-xl bg-primary/15 text-primary grid place-items-center mb-4">
                <Icon className="h-5 w-5" />
              </div>
              <div className="font-display text-lg font-semibold">{title}</div>
              <div className="text-sm text-muted-foreground mt-1">{body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* security strip */}
      <section id="security" className="relative z-10 px-6 md:px-12 py-20 max-w-7xl mx-auto">
        <div className="rounded-3xl bg-gradient-card p-10 md:p-14 shadow-card relative overflow-hidden">
          <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-col md:flex-row items-start gap-10">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 text-xs text-primary font-mono mb-4">
                <Lock className="h-3.5 w-3.5" /> SECURITY · CS 311
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-bold leading-tight">
                The vault is the product.
              </h2>
              <p className="text-muted-foreground mt-3 max-w-lg">
                Every login hashes the password before comparison. Five wrong tries locks the
                account. Tokens die at logout. You can verify all of it from the Security tab.
              </p>
            </div>
            <div className="w-full md:w-auto grid grid-cols-2 md:grid-cols-1 gap-3 md:min-w-[260px]">
              {[
                ["SHA-256", "password hashes"],
                ["5 / 5", "brute-force lockout"],
                ["32-char", "session tokens"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-background/50 border border-border p-4">
                  <div className="font-mono text-primary text-lg">{k}</div>
                  <div className="text-xs text-muted-foreground">{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="px-6 md:px-12 py-10 border-t border-border text-sm text-muted-foreground flex flex-col md:flex-row items-center justify-between gap-3">
        <div>© 2026 SimpliBank · CS 311 Software Quality Assurance</div>
        <div className="font-mono text-xs">v1.0 · 41/41 tests passing</div>
      </footer>
    </div>
  );
}
