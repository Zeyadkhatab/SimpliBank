import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { runOne, TEST_DEFS, TestResult } from "@/lib/test-suite";
import { CheckCircle2, XCircle, Loader2, Play, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

const SECTIONS = ["1 · Unit", "2 · Integration", "3 · System", "4 · Security", "5 · Performance"];

export default function Tests() {
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [running, setRunning] = useState(false);

  const summary = useMemo(() => {
    const all = Object.values(results);
    return {
      pass: all.filter((r) => r.status === "pass").length,
      fail: all.filter((r) => r.status === "fail").length,
      total: TEST_DEFS.length,
    };
  }, [results]);

  const run = async () => {
    setRunning(true);
    setResults({});
    for (const def of TEST_DEFS) {
      setResults((r) => ({ ...r, [def.id]: { ...def, status: "pending" } }));
      const res = await runOne(def);
      setResults((r) => ({ ...r, [def.id]: res }));
    }
    setRunning(false);
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
        <header className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <div className="text-sm text-muted-foreground flex items-center gap-2">
              <FlaskConical className="h-4 w-4" /> CS 311 · QA Suite
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold mt-1">Test runner</h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              The 15 graded test contracts from sections 1–5, executed live against the
              TypeScript SimpliBank core. The same logic ships as <span className="font-mono">simplibank.py</span> for the Python suite.
            </p>
          </div>
          <button onClick={run} disabled={running}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-hero text-primary-foreground font-semibold shadow-elevated hover:scale-[1.01] transition disabled:opacity-60">
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? "Running…" : "Run all tests"}
          </button>
        </header>

        <div className="grid grid-cols-3 gap-4">
          <Stat label="Total" val={summary.total} accent="text-foreground" />
          <Stat label="Passed" val={summary.pass} accent="text-primary" />
          <Stat label="Failed" val={summary.fail} accent={summary.fail ? "text-destructive" : "text-muted-foreground"} />
        </div>

        {SECTIONS.map((section) => {
          const tests = TEST_DEFS.filter((t) => t.section === section);
          return (
            <section key={section}>
              <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
                <span className="font-mono text-primary">§</span> Section {section}
              </h2>
              <ul className="rounded-2xl glass divide-y divide-border overflow-hidden">
                {tests.map((t) => {
                  const r = results[t.id];
                  return (
                    <li key={t.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <StatusIcon status={r?.status} />
                        <div className="min-w-0">
                          <div className="font-mono text-xs text-muted-foreground">{t.id}</div>
                          <div className="font-medium truncate">{t.title}</div>
                          {r?.detail && (
                            <div className="text-xs text-destructive font-mono mt-1 truncate">{r.detail}</div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs font-mono text-muted-foreground shrink-0">
                        {r?.durationMs != null ? `${r.durationMs.toFixed(1)} ms` : "—"}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <div className="rounded-2xl glass p-5 text-sm text-muted-foreground">
          <div className="font-semibold text-foreground mb-1">📁 Python suite</div>
          The original 5 Python test files run against the matching{" "}
          <span className="font-mono text-foreground">simplibank.py</span> module — all 41 tests pass:
          <pre className="mt-3 p-3 rounded-lg bg-background/60 font-mono text-xs overflow-x-auto">
{`$ python -m unittest section1_unit_tests section2_integration_tests \\
                     section3_system_tests section4_security_tests \\
                     section5_performance_tests
Ran 41 tests in 0.024s — OK`}
          </pre>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, val, accent }: { label: string; val: number; accent: string }) {
  return (
    <div className="rounded-2xl glass p-5">
      <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={cn("font-display text-4xl font-bold mt-1", accent)}>{val}</div>
    </div>
  );
}

function StatusIcon({ status }: { status?: TestResult["status"] }) {
  if (status === "pass") return <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />;
  if (status === "fail") return <XCircle className="h-5 w-5 text-destructive shrink-0" />;
  if (status === "pending") return <Loader2 className="h-5 w-5 text-muted-foreground animate-spin shrink-0" />;
  return <div className="h-5 w-5 rounded-full border border-border shrink-0" />;
}
