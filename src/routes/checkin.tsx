import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell, PageHeader, Card, NeonButton } from "@/components/Shell";
import { useDccData, upsertRecord, uid, todayStr, nowTime, type DailyRecord } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/checkin")({ component: CheckinPage });

function CheckinPage() {
  const { students, records } = useDccData();
  const [date, setDate] = useState(todayStr());

  const byStudent = useMemo(() => {
    const m = new Map<string, DailyRecord>();
    records.filter(r => r.date === date).forEach(r => m.set(r.studentId, r));
    return m;
  }, [records, date]);

  function check(studentId: string) {
    const existing = byStudent.get(studentId);
    const rec: DailyRecord = {
      id: existing?.id || uid(),
      studentId,
      date,
      status: "present",
      arriveTime: existing?.arriveTime || nowTime(),
      ...existing,
    };
    rec.arriveTime = existing?.arriveTime || nowTime();
    rec.status = "present";
    upsertRecord(rec);
    toast.success(`已登記入園 ${nowTime()}`);
  }

  function setLeave(studentId: string, t: string) {
    const existing = byStudent.get(studentId);
    upsertRecord({
      id: existing?.id || uid(),
      studentId, date,
      status: existing?.status || "present",
      ...existing,
      leaveTime: t,
    });
  }

  return (
    <Shell>
      <PageHeader
        title="每日入園登記"
        subtitle="一鍵登記入園與離園時間"
        action={
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">日期</span>
            <input type="date" className="input-neon" value={date} onChange={e => setDate(e.target.value)} />
          </div>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="table-neon">
            <thead>
              <tr>
                <th>姓名</th><th>班級</th><th>狀態</th>
                <th>入園時間</th><th>離園時間</th><th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => {
                const r = byStudent.get(s.id);
                return (
                  <tr key={s.id}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.className}</td>
                    <td>
                      {r ? <StatusBadge status={r.status} /> : <span className="text-muted-foreground text-sm">未登記</span>}
                    </td>
                    <td className="font-mono">{r?.arriveTime || "—"}</td>
                    <td>
                      <input type="time" className="input-neon max-w-[120px]" value={r?.leaveTime || ""}
                        onChange={e => setLeave(s.id, e.target.value)} />
                    </td>
                    <td className="text-right">
                      <NeonButton onClick={() => check(s.id)}>入園打卡</NeonButton>
                    </td>
                  </tr>
                );
              })}
              {students.length === 0 && <tr><td colSpan={6} className="text-center text-muted-foreground py-8">尚未建立學生</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </Shell>
  );
}

export function StatusBadge({ status }: { status: "present" | "leave" | "absent" }) {
  const map = {
    present: { label: "出席", color: "oklch(0.85 0.18 200)" },
    leave: { label: "請假", color: "oklch(0.82 0.18 80)" },
    absent: { label: "缺席", color: "oklch(0.72 0.28 30)" },
  } as const;
  const c = map[status];
  return <span className="badge-pill" style={{ color: c.color }}>● {c.label}</span>;
}
