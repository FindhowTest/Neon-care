import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell, PageHeader, Card } from "@/components/Shell";
import { useDccData, upsertRecord, uid, todayStr, type DailyRecord, type AttendanceStatus } from "@/lib/store";
import { StatusBadge } from "./checkin";

export const Route = createFileRoute("/attendance")({ component: AttendancePage });

function AttendancePage() {
  const { students, records } = useDccData();
  const [date, setDate] = useState(todayStr());

  const map = useMemo(() => {
    const m = new Map<string, DailyRecord>();
    records.filter(r => r.date === date).forEach(r => m.set(r.studentId, r));
    return m;
  }, [records, date]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    const existing = map.get(studentId);
    upsertRecord({
      id: existing?.id || uid(),
      studentId, date, status,
      ...existing,
      // override status last
    } as DailyRecord);
    // ensure status overrides
    const list = JSON.parse(localStorage.getItem("dcc:records") || "[]") as DailyRecord[];
    const i = list.findIndex(r => r.studentId === studentId && r.date === date);
    if (i >= 0) { list[i].status = status; localStorage.setItem("dcc:records", JSON.stringify(list)); window.dispatchEvent(new CustomEvent("dcc:update")); }
  }

  return (
    <Shell>
      <PageHeader
        title="出席 / 請假 / 缺席"
        subtitle="標記學生的出席狀態，請假可加註原因"
        action={<input type="date" className="input-neon" value={date} onChange={e => setDate(e.target.value)} />}
      />
      <Card>
        <div className="overflow-x-auto">
          <table className="table-neon">
            <thead><tr><th>姓名</th><th>班級</th><th>狀態</th><th>原因 / 備註</th><th className="text-right">變更</th></tr></thead>
            <tbody>
              {students.map(s => {
                const r = map.get(s.id);
                return (
                  <tr key={s.id}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.className}</td>
                    <td>{r ? <StatusBadge status={r.status} /> : <span className="text-muted-foreground text-sm">未登記</span>}</td>
                    <td>
                      <input className="input-neon" value={r?.note || ""} placeholder="例：感冒請假一天"
                        onChange={e => {
                          const list = JSON.parse(localStorage.getItem("dcc:records") || "[]") as DailyRecord[];
                          const i = list.findIndex(x => x.studentId === s.id && x.date === date);
                          if (i >= 0) { list[i].note = e.target.value; localStorage.setItem("dcc:records", JSON.stringify(list)); window.dispatchEvent(new CustomEvent("dcc:update")); }
                          else { upsertRecord({ id: uid(), studentId: s.id, date, status: r?.status || "present", note: e.target.value }); }
                        }} />
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <PillBtn label="出席" color="oklch(0.85 0.18 200)" onClick={() => setStatus(s.id, "present")} active={r?.status === "present"} />
                      <PillBtn label="請假" color="oklch(0.82 0.18 80)" onClick={() => setStatus(s.id, "leave")} active={r?.status === "leave"} />
                      <PillBtn label="缺席" color="oklch(0.72 0.28 30)" onClick={() => setStatus(s.id, "absent")} active={r?.status === "absent"} />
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

function PillBtn({ label, color, onClick, active }: { label: string; color: string; onClick: () => void; active?: boolean }) {
  return (
    <button onClick={onClick}
      className="ml-2 px-3 py-1 rounded-full text-xs font-semibold transition-all"
      style={{
        color: active ? "#0b0b14" : color,
        background: active ? color : "transparent",
        border: `1px solid ${color}`,
        boxShadow: active ? `0 0 14px ${color}` : "none",
      }}>{label}</button>
  );
}
