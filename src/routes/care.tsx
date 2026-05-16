import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell, PageHeader, Card, NeonButton } from "@/components/Shell";
import { useDccData, upsertRecord, uid, todayStr, nowTime, type DailyRecord } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/care")({ component: CarePage });

function CarePage() {
  const { students, records } = useDccData();
  const [date, setDate] = useState(todayStr());

  const map = useMemo(() => {
    const m = new Map<string, DailyRecord>();
    records.filter(r => r.date === date).forEach(r => m.set(r.studentId, r));
    return m;
  }, [records, date]);

  function patch(studentId: string, p: Partial<DailyRecord>) {
    const existing = map.get(studentId);
    upsertRecord({
      id: existing?.id || uid(),
      studentId, date,
      status: existing?.status || "present",
      ...existing,
      ...p,
    });
  }

  const earlyCount = Array.from(map.values()).filter(r => r.earlyCare).length;
  const extCount = Array.from(map.values()).filter(r => r.extendedCare).length;

  return (
    <Shell>
      <PageHeader
        title="早托 / 延托紀錄"
        subtitle={`本日早托 ${earlyCount} 位 · 延托 ${extCount} 位`}
        action={
          <input type="date" className="input-neon" value={date} onChange={e => setDate(e.target.value)} />
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="table-neon">
            <thead>
              <tr>
                <th>姓名</th><th>班級</th>
                <th>早托</th><th>早托時間</th>
                <th>延托</th><th>延托時間</th>
                <th>備註</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => {
                const r = map.get(s.id);
                return (
                  <tr key={s.id}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.className}</td>
                    <td>
                      <Toggle on={!!r?.earlyCare} onClick={() => patch(s.id, { earlyCare: !r?.earlyCare, earlyCareTime: !r?.earlyCare ? (r?.earlyCareTime || nowTime()) : r?.earlyCareTime })} />
                    </td>
                    <td>
                      <input type="time" className="input-neon max-w-[120px]" value={r?.earlyCareTime || ""} onChange={e => patch(s.id, { earlyCareTime: e.target.value })} disabled={!r?.earlyCare} />
                    </td>
                    <td>
                      <Toggle on={!!r?.extendedCare} variant="magenta" onClick={() => patch(s.id, { extendedCare: !r?.extendedCare, extendedCareTime: !r?.extendedCare ? (r?.extendedCareTime || nowTime()) : r?.extendedCareTime })} />
                    </td>
                    <td>
                      <input type="time" className="input-neon max-w-[120px]" value={r?.extendedCareTime || ""} onChange={e => patch(s.id, { extendedCareTime: e.target.value })} disabled={!r?.extendedCare} />
                    </td>
                    <td>
                      <input className="input-neon" value={r?.note || ""} onChange={e => patch(s.id, { note: e.target.value })} placeholder="備註…" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <NeonButton onClick={() => toast.success("已自動儲存")}>儲存提示</NeonButton>
        </div>
      </Card>
    </Shell>
  );
}

function Toggle({ on, onClick, variant = "cyan" }: { on: boolean; onClick: () => void; variant?: "cyan" | "magenta" }) {
  const color = variant === "magenta" ? "oklch(0.72 0.28 330)" : "oklch(0.85 0.18 200)";
  return (
    <button onClick={onClick}
      className="relative h-7 w-12 rounded-full transition-all"
      style={{
        background: on ? `linear-gradient(135deg, ${color}, oklch(0.65 0.25 290))` : "oklch(0.30 0.04 270)",
        boxShadow: on ? `0 0 14px ${color}` : "none",
        border: "1px solid oklch(0.45 0.06 280 / 0.6)",
      }}>
      <span className="absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all"
        style={{ left: on ? "calc(100% - 1.6rem)" : "2px", boxShadow: "0 2px 8px oklch(0 0 0 / 0.4)" }} />
    </button>
  );
}
