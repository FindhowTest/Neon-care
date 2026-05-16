import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell, PageHeader, Card } from "@/components/Shell";
import { useDccData, upsertRecord, uid, todayStr, type DailyRecord } from "@/lib/store";

export const Route = createFileRoute("/temperature")({ component: TempPage });

function TempPage() {
  const { students, records } = useDccData();
  const [date, setDate] = useState(todayStr());

  const map = useMemo(() => {
    const m = new Map<string, DailyRecord>();
    records.filter(r => r.date === date).forEach(r => m.set(r.studentId, r));
    return m;
  }, [records, date]);

  function patch(studentId: string, temp: number | undefined) {
    const existing = map.get(studentId);
    upsertRecord({
      id: existing?.id || uid(),
      studentId, date,
      status: existing?.status || "present",
      ...existing,
      temperature: temp,
    });
  }

  const fever = Array.from(map.values()).filter(r => (r.temperature ?? 0) >= 37.5).length;

  return (
    <Shell>
      <PageHeader
        title="體溫紀錄"
        subtitle={`本日已測 ${Array.from(map.values()).filter(r => r.temperature != null).length} 位 · 異常 ${fever} 位`}
        action={<input type="date" className="input-neon" value={date} onChange={e => setDate(e.target.value)} />}
      />
      <Card>
        <div className="overflow-x-auto">
          <table className="table-neon">
            <thead><tr><th>姓名</th><th>班級</th><th>體溫 (°C)</th><th>狀態</th></tr></thead>
            <tbody>
              {students.map(s => {
                const r = map.get(s.id);
                const t = r?.temperature;
                const isFever = t != null && t >= 37.5;
                return (
                  <tr key={s.id}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.className}</td>
                    <td>
                      <input type="number" step="0.1" min="34" max="42" className="input-neon max-w-[120px]"
                        value={t ?? ""}
                        onChange={e => patch(s.id, e.target.value === "" ? undefined : Number(e.target.value))} />
                    </td>
                    <td>
                      {t == null ? <span className="text-muted-foreground text-sm">未量測</span> :
                        isFever ? <span className="badge-pill" style={{ color: "oklch(0.72 0.28 30)" }}>● 異常</span> :
                        <span className="badge-pill" style={{ color: "oklch(0.78 0.18 160)" }}>● 正常</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </Shell>
  );
}
