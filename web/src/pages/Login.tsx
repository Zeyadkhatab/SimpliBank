import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthShell } from "@/components/AuthShell";
import { useBank } from "@/lib/bank-context";
import { toast } from "sonner";
import { AccountLockedError } from "@/lib/simplibank";

export default function Login() {
  const { login } = useBank();
  const nav = useNavigate();
  const [username, setU] = useState("alice");
  const [password, setP] = useState("alicepass1");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(username.trim(), password);
      toast.success(`Welcome back, ${username}`);
      nav("/app");
    } catch (err) {
      const msg = err instanceof AccountLockedError
        ? "Account locked after too many failed attempts."
        : "Invalid credentials.";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your SimpliBank account."
      footer={<>No account? <Link to="/register" className="text-primary font-medium">Create one</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Username">
          <input value={username} onChange={(e) => setU(e.target.value)} required
            className="auth-input" autoComplete="username" />
        </Field>
        <Field label="Password">
          <input type="password" value={password} onChange={(e) => setP(e.target.value)} required
            className="auth-input" autoComplete="current-password" />
        </Field>
        <button disabled={busy}
          className="w-full py-3.5 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-elevated hover:scale-[1.01] transition disabled:opacity-60">
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="text-xs text-muted-foreground font-mono text-center">
          Demo: alice / alicepass1 · bob / bobpass123
        </div>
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
