import { FormEvent, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useBank } from "@/lib/bank-context";
import { bank } from "@/lib/simplibank";
import { ArrowRight, Send } from "lucide-react";
import { toast } from "sonner";

export default function Transfer() {
  const { session, refresh, bump } = useBank();
  const [recipient, setR] = useState("bob");
  const [amount, setA] = useState("50");
  const [note, setN] = useState("");
  const [busy, setBusy] = useState(false);

  const recipients = useMemo(
    () => bank.listUsers().filter((u) => u !== session?.username),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, refresh],
  );
  const balance = session ? bank.getBalance(session.token) : 0;

  if (!session) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      bank.transfer(session.token, recipient.trim(), Number(amount), note || undefined);
      toast.success(`Sent $${amount} to ${recipient}`);
      setA("0"); setN("");
      bump();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-3xl mx-auto">
        <header>
          <div className="text-sm text-muted-foreground">Move money</div>
          <h1 className="font-display text-3xl md:text-4xl font-bold mt-1">Send a transfer</h1>
          <p className="text-muted-foreground mt-2">
            Available: <span className="font-mono text-foreground">${balance.toFixed(2)}</span>
          </p>
        </header>

        <form onSubmit={submit} className="mt-8 rounded-3xl bg-gradient-card p-1 shadow-card">
          <div className="rounded-[22px] bg-card p-6 md:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex-1 rounded-xl bg-muted/50 p-4">
                <div className="text-xs text-muted-foreground">From</div>
                <div className="font-display text-lg font-semibold">@{session.username}</div>
              </div>
              <ArrowRight className="text-muted-foreground" />
              <div className="flex-1 rounded-xl bg-muted/50 p-4">
                <div className="text-xs text-muted-foreground">To</div>
                <select value={recipient} onChange={(e) => setR(e.target.value)}
                  className="w-full bg-transparent font-display text-lg font-semibold outline-none">
                  {recipients.map((u) => <option key={u} value={u}>@{u}</option>)}
                </select>
              </div>
            </div>

            <label className="block">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Amount</span>
              <div className="mt-1 flex items-center gap-2 rounded-xl bg-input border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 px-4">
                <span className="text-2xl text-muted-foreground">$</span>
                <input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setA(e.target.value)} required
                  className="flex-1 bg-transparent py-4 outline-none font-display text-3xl font-bold" />
              </div>
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Note (optional)</span>
              <input value={note} onChange={(e) => setN(e.target.value)}
                placeholder="Pizza split"
                className="mt-1 w-full px-4 py-3 rounded-xl bg-input border border-border focus:border-primary focus:ring-2 focus:ring-primary/30 outline-none" />
            </label>

            <button disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-elevated hover:scale-[1.01] transition disabled:opacity-60">
              <Send className="h-4 w-4" /> {busy ? "Sending…" : `Send $${amount || 0}`}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
