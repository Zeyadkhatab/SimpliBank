import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useBank } from "@/lib/bank-context";
import { bank } from "@/lib/simplibank";
import { ArrowDownLeft, ArrowUpRight, Plus, Wallet } from "lucide-react";
import { toast } from "sonner";

export default function Dashboard() {
  const { session, refresh, bump } = useBank();
  const [amount, setAmount] = useState("100");
  const [busy, setBusy] = useState(false);

  const { balance, history } = useMemo(() => {
    if (!session) return { balance: 0, history: [] as ReturnType<typeof bank.getHistory> };
    return { balance: bank.getBalance(session.token), history: bank.getHistory(session.token) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, refresh]);

  if (!session) return null;

  const doDeposit = async () => {
    setBusy(true);
    try { bank.deposit(session.token, Number(amount), "Cash deposit"); toast.success(`Deposited $${amount}`); bump(); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const doWithdraw = async () => {
    setBusy(true);
    try { bank.withdraw(session.token, Number(amount), "ATM withdrawal"); toast.success(`Withdrew $${amount}`); bump(); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
        <header className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <div className="text-sm text-muted-foreground">Hello, {session.username} 👋</div>
            <h1 className="font-display text-3xl md:text-4xl font-bold mt-1">Your money</h1>
          </div>
          <div className="text-xs font-mono text-muted-foreground glass px-3 py-1.5 rounded-full">
            session · {session.token.slice(0, 8)}…
          </div>
        </header>

        {/* Balance card */}
        <div className="relative rounded-3xl bg-gradient-card p-1 shadow-elevated">
          <div className="rounded-[22px] bg-card p-7 md:p-10 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
            <div className="relative flex items-start justify-between flex-wrap gap-6">
              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">Available balance</div>
                <div className="font-display text-5xl md:text-6xl font-bold mt-2">
                  ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-sm text-muted-foreground mt-2">USD · primary account</div>
              </div>
              <div className="h-14 w-14 rounded-2xl bg-gradient-mint grid place-items-center animate-pulse-glow">
                <Wallet className="h-7 w-7 text-primary-foreground" />
              </div>
            </div>

            <div className="relative mt-8 flex flex-col sm:flex-row gap-3">
              <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-input border border-border focus:border-primary focus:ring-2 focus:ring-primary/30 outline-none font-mono text-lg" />
              <button onClick={doDeposit} disabled={busy}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:shadow-glow transition disabled:opacity-60">
                <Plus className="h-4 w-4" /> Deposit
              </button>
              <button onClick={doWithdraw} disabled={busy}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-muted hover:bg-muted/70 font-semibold transition disabled:opacity-60">
                <ArrowDownLeft className="h-4 w-4" /> Withdraw
              </button>
            </div>
          </div>
        </div>

        {/* History */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold">Recent activity</h2>
            <span className="text-xs text-muted-foreground font-mono">{history.length} transactions</span>
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl glass p-10 text-center text-muted-foreground">
              No activity yet. Try a deposit above.
            </div>
          ) : (
            <ul className="rounded-2xl glass divide-y divide-border overflow-hidden">
              {[...history].reverse().map((t, i) => {
                const isIn = t.type === "deposit";
                return (
                  <li key={i} className="flex items-center justify-between p-4 hover:bg-muted/30 transition">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-full grid place-items-center ${isIn ? "bg-primary/15 text-primary" : "bg-destructive/15 text-destructive"}`}>
                        {isIn ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                      </div>
                      <div>
                        <div className="font-medium capitalize">{t.note ?? t.type}</div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(t.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono font-semibold ${isIn ? "text-primary" : ""}`}>
                        {isIn ? "+" : "−"} ${t.amount.toFixed(2)}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">bal ${t.balance.toFixed(2)}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
