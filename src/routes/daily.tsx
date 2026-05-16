import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell, PageHeader, Card, Stat, NeonButton } from "@/components/Shell";
import { useDccData, todayStr } from "@/lib/store";
import * as XLSX from "xlsx";
import { toast } from "sonner";

export const Route = createFileRoute("/daily")({ component: DailyPage });

function DailyPage() {
  const { students, records } = useDccData();
  const [date, setDate] = useState(todayStr());

  const rows = useMemo(() => {
    const recs = records.filter(r => r.date === date);
    return students.map(s => {
      const r = recs.find(x => x.studentId === s.id);
      return {
        姓名: s.name, 班級: s.className,
        狀態: r ? ({ present: "出席", leave: "請假", absent: "缺席" } as const)[r.status] : "未登記",
        入園時間: r?.arriveTime || "",
        離園時間: r?.leaveTime || "",
        早托: r?.earlyCare ? `✓ ${r.earlyCareTime || ""}` : "",
        延托: r?.extendedCare ? `✓ ${r.extendedCareTime || ""}` : "",
        體溫: r?.temperature ?? "",
        備註: r?.note || "",
      };
    });
  }, [students, records, date]);

  const stats = useMemo(() => {
    const recs = records.filter(r => r.date === date);
    return {
      total: students.length,
      present: recs.filter(r => r.status === "present").length,
      leave: recs.filter(r => r.status === "leave").length,
      absent: recs.filter(r => r.status === "absent").length,
      early: recs.filter(r => r.earlyCare).length,
      extended: recs.filter(r => r.extendedCare).length,
    };
  }, [students, records, date]);

  function exportDay() {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, date);
    XLSX.writeFile(wb, `每日統計_${date}.xlsx`);
    toast.success("已匯出 Excel");
  }

  return (
    <Shell>
      <PageHeader
        title="每日統計"
        subtitle="單日入園 / 早延托 / 出席彙整"
        action={
          <div className="flex items-center gap-2">
            <input type="date" className="input-neon" value={date} onChange={e => setDate(e.target.value)} />
            <NeonButton variant="magenta" onClick={exportDay}>匯出當日 Excel</NeonButton>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
        <Stat label="學生" value={stats.total} />
        <Stat label="出席" value={stats.present} accent="cyan" />
        <Stat label="請假" value={stats.leave} accent="amber" />
        <Stat label="缺席" value={stats.absent} accent="magenta" />
        <Stat label="早托" value={stats.early} accent="violet" />
        <Stat label="延托" value={stats.extended} accent="violet" />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="table-neon">
            <thead>
              <tr>{Object.keys(rows[0] || { 姓名: "" }).map(k => <th key={k}>{k}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{String(v) || "—"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Shell>
  );
}
