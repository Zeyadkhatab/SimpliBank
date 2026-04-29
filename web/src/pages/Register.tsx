import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthShell } from "@/components/AuthShell";
import { useBank } from "@/lib/bank-context";
import { toast } from "sonner";
import { InvalidInputError } from "@/lib/simplibank";

export default function Register() {
  const { register } = useBank();
  const nav = useNavigate();
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [initial, setI] = useState("100");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(username.trim(), password, Number(initial));
      toast.success(`Account opened. Welcome, ${username}.`);
      nav("/app");
    } catch (err) {
      const msg = err instanceof InvalidInputError ? err.message : "Could not register.";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Open an account"
      subtitle="Takes 30 seconds. No paperwork."
      footer={<>Already with us? <Link to="/login" className="text-primary font-medium">Sign in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Username">
          <input value={username} onChange={(e) => setU(e.target.value)} required minLength={2}
            className="auth-input" placeholder="alice" />
        </Field>
        <Field label="Password (min 8 chars)">
          <input type="password" value={password} onChange={(e) => setP(e.target.value)} required minLength={8}
            className="auth-input" placeholder="••••••••" />
        </Field>
        <Field label="Opening deposit ($)">
          <input type="number" min="0" step="0.01" value={initial} onChange={(e) => setI(e.target.value)} required
            className="auth-input" />
        </Field>
        <button disabled={busy}
          className="w-full py-3.5 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-elevated hover:scale-[1.01] transition disabled:opacity-60">
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <style>{`.auth-input{width:100%;padding:0.85rem 1rem;border-radius:0.75rem;background:hsl(var(--input));border:1px solid hsl(var(--border));color:hsl(var(--foreground));outline:none;transition:all .2s}.auth-input:focus{border-color:hsl(var(--primary));box-shadow:0 0 0 3px hsl(var(--primary)/0.2)}`}</style>
    </AuthShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-muted-foreground font-medium">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
