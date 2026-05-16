import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "總覽" },
  { to: "/students", label: "學生基本資料" },
  { to: "/checkin", label: "每日入園登記" },
  { to: "/care", label: "早托 / 延托" },
  { to: "/attendance", label: "出席 / 請假" },
  { to: "/temperature", label: "體溫紀錄" },
  { to: "/daily", label: "每日統計" },
  { to: "/monthly", label: "月報表 / 匯出" },
];

export function Shell({ children }: { children: ReactNode }) {
  const loc = useLocation();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border/60">
        <div className="max-w-7xl mx-auto px-5 py-4 flex items-center gap-6">
          <Link to="/" className="flex items-center gap-3">
            <div className="relative h-9 w-9 rounded-xl grid place-items-center"
              style={{
                background: "linear-gradient(135deg, oklch(0.30 0.18 200), oklch(0.30 0.22 330))",
                boxShadow: "0 0 18px oklch(0.85 0.18 200 / 0.55), 0 0 36px oklch(0.72 0.28 330 / 0.35)",
              }}>
              <span className="text-white font-black">早</span>
            </div>
            <div className="leading-tight">
              <div className="text-sm uppercase tracking-[0.18em] text-muted-foreground">Daycare</div>
              <div className="text-lg font-bold glow-text">早延托登載系統</div>
            </div>
          </Link>
          <nav className="ml-auto flex items-center gap-1 overflow-x-auto">
            {NAV.map(n => (
              <Link key={n.to} to={n.to} className="nav-pill" data-active={loc.pathname === n.to}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-5 py-8">{children}</main>
      <footer className="max-w-7xl mx-auto px-5 py-10 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} 早延托登載系統 · 流線霓虹介面
      </footer>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-3xl font-bold glow-text">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`glass rounded-2xl p-5 ${className}`}>{children}</div>;
}

export function NeonButton({
  children, onClick, type = "button", variant = "cyan", className = "", disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "cyan" | "magenta" | "violet";
  className?: string;
  disabled?: boolean;
}) {
  const v = variant === "magenta" ? "btn-neon-magenta" : variant === "violet" ? "btn-neon-violet" : "";
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`btn-neon ${v} ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}>
      <span className="relative z-[2]">{children}</span>
    </button>
  );
}

export function Stat({ label, value, accent = "cyan" }: { label: string; value: ReactNode; accent?: "cyan" | "magenta" | "violet" | "amber" }) {
  const color = accent === "magenta" ? "oklch(0.72 0.28 330)" : accent === "violet" ? "oklch(0.65 0.25 290)" : accent === "amber" ? "oklch(0.82 0.18 80)" : "oklch(0.85 0.18 200)";
  return (
    <div className="glass rounded-2xl p-5 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-30 blur-2xl"
        style={{ background: color }} />
      <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="text-3xl font-bold mt-2" style={{ color }}>{value}</div>
    </div>
  );
}
