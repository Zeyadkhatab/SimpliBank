import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useBank } from "@/lib/bank-context";
import { bank } from "@/lib/simplibank";
import { ShieldCheck, Lock, Eye, EyeOff } from "lucide-react";

export default function Security() {
  const { session, refresh } = useBank();
  const [reveal, setReveal] = useState(false);

  const data = useMemo(() => {
    const users = bank.listUsers().map((u) => ({
      username: u,
      hash: bank.getStoredHash(u),
      failed: bank.getFailedAttempts(u),
      locked: bank.isLocked(u),
    }));
    return users;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  if (!session) return null;

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
        <header>
          <div className="text-sm text-muted-foreground">Security</div>
          <h1 className="font-display text-3xl md:text-4xl font-bold mt-1">Vault & sessions</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">
            What the bank actually stores and enforces. Verified by the security tests in
            section&nbsp;4 of the QA suite.
          </p>
        </header>

        <div className="grid md:grid-cols-3 gap-4">
          {[
            { icon: Lock, label: "Hash function", val: "SHA-256" },
            { icon: ShieldCheck, label: "Lockout threshold", val: `${5} attempts` },
            { icon: ShieldCheck, label: "Session token", val: `${session.token.length} chars` },
          ].map(({ icon: Icon, label, val }) => (
            <div key={label} className="rounded-2xl glass p-5">
              <Icon className="h-5 w-5 text-primary mb-3" />
              <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
              <div className="font-display text-xl font-semibold mt-1">{val}</div>
            </div>
          ))}
        </div>

        <section className="rounded-2xl glass overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-border">
            <h2 className="font-display text-lg font-semibold">User credential store</h2>
            <button onClick={() => setReveal((r) => !r)}
              className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted/60 hover:bg-muted">
              {reveal ? <><EyeOff className="h-3.5 w-3.5" /> Hide hashes</> : <><Eye className="h-3.5 w-3.5" /> Reveal hashes</>}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-muted-foreground">
                <tr><th className="text-left p-4">User</th><th className="text-left p-4">Stored credential</th><th className="text-left p-4">Failed</th><th className="text-left p-4">Status</th></tr>
              </thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u.username} className="border-t border-border">
                    <td className="p-4 font-medium">@{u.username}</td>
                    <td className="p-4 font-mono text-xs text-muted-foreground">
                      {reveal ? u.hash : "•".repeat(24) + u.hash.slice(-6)}
                    </td>
                    <td className="p-4 font-mono">{u.failed}/5</td>
                    <td className="p-4">
                      {u.locked
                        ? <span className="text-xs px-2 py-1 rounded-full bg-destructive/20 text-destructive">Locked</span>
                        : <span className="text-xs px-2 py-1 rounded-full bg-primary/15 text-primary">Active</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 text-xs text-muted-foreground border-t border-border">
            Note: only hashes are kept — no plaintext is ever stored or transmitted.
          </div>
        </section>
      </div>
    </AppShell>
  );
}
