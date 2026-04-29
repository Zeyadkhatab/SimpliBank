import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ArrowLeft } from "lucide-react";

export function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: ReactNode; footer: ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-card relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-primary/30 blur-3xl" />
        <Link to="/" className="relative flex items-center gap-2 group w-fit">
          <div className="h-9 w-9 rounded-xl bg-gradient-mint shadow-glow grid place-items-center">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight">SimpliBank</span>
        </Link>
        <div className="relative">
          <h1 className="font-display text-5xl font-bold leading-tight">
            Money that<br/>moves with you.
          </h1>
          <p className="text-muted-foreground mt-4 max-w-sm">
            A modern banking layer with the safety nets of a stress-tested core — built and
            verified by the QA team.
          </p>
        </div>
        <div className="relative text-xs text-muted-foreground font-mono">
          41 tests · 100% green · zero flakes
        </div>
      </div>

      <div className="flex flex-col p-6 md:p-12">
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground w-fit">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
          <h2 className="font-display text-3xl font-bold">{title}</h2>
          <p className="text-muted-foreground mt-1">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-sm text-muted-foreground text-center">{footer}</div>
        </div>
      </div>
    </div>
  );
}
