import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell, PageHeader, Card, Stat, NeonButton } from "@/components/Shell";
import { useDccData, todayStr } from "@/lib/store";

export const Route = createFileRoute("/")({ component: Index });

function Index() {
  const { students, records } = useDccData();
  const today = todayStr();
  const todayRecs = records.filter(r => r.date === today);
  const present = todayRecs.filter(r => r.status === "present").length;
  const leave = todayRecs.filter(r => r.status === "leave").length;
  const absent = todayRecs.filter(r => r.status === "absent").length;
  const early = todayRecs.filter(r => r.earlyCare).length;
  const extended = todayRecs.filter(r => r.extendedCare).length;
  const fever = todayRecs.filter(r => (r.temperature ?? 0) >= 37.5).length;

  return (
    <Shell>
      <PageHeader
        title="今日總覽"
        subtitle={`${today} · 即時掌握園所出席與早延托狀況`}
        action={
          <div className="flex gap-2">
            <Link to="/checkin"><NeonButton>+ 入園登記</NeonButton></Link>
            <Link to="/monthly"><NeonButton variant="magenta">匯出 Excel</NeonButton></Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <Stat label="學生人數" value={students.length} accent="cyan" />
        <Stat label="今日出席" value={present} accent="cyan" />
        <Stat label="請假" value={leave} accent="amber" />
        <Stat label="缺席" value={absent} accent="magenta" />
        <Stat label="早托" value={early} accent="violet" />
        <Stat label="延托" value={extended} accent="violet" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">快速入口</h2>
            <span className="text-xs text-muted-foreground">常用功能</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { to: "/students", label: "學生基本資料", v: "cyan" as const },
              { to: "/checkin", label: "每日入園登記", v: "cyan" as const },
              { to: "/care", label: "早托 / 延托", v: "violet" as const },
              { to: "/attendance", label: "出席 / 請假", v: "magenta" as const },
              { to: "/temperature", label: "體溫紀錄", v: "magenta" as const },
              { to: "/daily", label: "每日統計", v: "cyan" as const },
              { to: "/monthly", label: "月統計報表", v: "violet" as const },
            ].map(i => (
              <Link key={i.to} to={i.to}>
                <NeonButton variant={i.v} className="w-full">{i.label}</NeonButton>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">今日提醒</h2>
            <span className="text-xs text-muted-foreground">健康與關懷</span>
          </div>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/60">
              <span>體溫異常 (≥ 37.5°C)</span>
              <span className="badge-pill" style={{ color: "oklch(0.72 0.28 30)" }}>{fever} 位</span>
            </li>
            <li className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/60">
              <span>尚未登記入園</span>
              <span className="badge-pill" style={{ color: "oklch(0.85 0.18 200)" }}>
                {Math.max(0, students.length - todayRecs.length)} 位
              </span>
            </li>
            <li className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/60">
              <span>今日延托人次</span>
              <span className="badge-pill" style={{ color: "oklch(0.72 0.28 330)" }}>{extended} 位</span>
            </li>
          </ul>
        </Card>
      </div>
    </Shell>
  );
}
