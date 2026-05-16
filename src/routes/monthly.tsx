import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell, PageHeader, Card, Stat, NeonButton } from "@/components/Shell";
import { useDccData } from "@/lib/store";
import * as XLSX from "xlsx";
import { toast } from "sonner";

export const Route = createFileRoute("/monthly")({ component: MonthlyPage });

function MonthlyPage() {
  const { students, records } = useDccData();
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);

  const monthRecs = useMemo(() => records.filter(r => r.date.startsWith(month)), [records, month]);

  const perStudent = useMemo(() => {
    return students.map(s => {
      const rs = monthRecs.filter(r => r.studentId === s.id);
      return {
        姓名: s.name,
        班級: s.className,
        出席天數: rs.filter(r => r.status === "present").length,
        請假天數: rs.filter(r => r.status === "leave").length,
        缺席天數: rs.filter(r => r.status === "absent").length,
        早托次數: rs.filter(r => r.earlyCare).length,
        延托次數: rs.filter(r => r.extendedCare).length,
        平均體溫: avg(rs.map(r => r.temperature).filter((x): x is number => x != null)),
        異常體溫次數: rs.filter(r => (r.temperature ?? 0) >= 37.5).length,
      };
    });
  }, [students, monthRecs]);

  const totals = useMemo(() => ({
    present: perStudent.reduce((a, b) => a + b.出席天數, 0),
    leave: perStudent.reduce((a, b) => a + b.請假天數, 0),
    absent: perStudent.reduce((a, b) => a + b.缺席天數, 0),
    early: perStudent.reduce((a, b) => a + b.早托次數, 0),
    extended: perStudent.reduce((a, b) => a + b.延托次數, 0),
  }), [perStudent]);

  function exportMonthly() {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(perStudent), `月統計_${month}`);

    const detail = monthRecs.map(r => {
      const s = students.find(x => x.id === r.studentId);
      return {
        日期: r.date,
        姓名: s?.name || "",
        班級: s?.className || "",
        狀態: ({ present: "出席", leave: "請假", absent: "缺席" } as const)[r.status],
        入園時間: r.arriveTime || "",
        離園時間: r.leaveTime || "",
        早托: r.earlyCare ? "✓" : "",
        早托時間: r.earlyCareTime || "",
        延托: r.extendedCare ? "✓" : "",
        延托時間: r.extendedCareTime || "",
        體溫: r.temperature ?? "",
        備註: r.note || "",
      };
    }).sort((a, b) => a.日期.localeCompare(b.日期) || a.姓名.localeCompare(b.姓名));

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detail), `逐日明細`);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(students.map(s => ({
      姓名: s.name, 班級: s.className, 家長: s.parent, 電話: s.phone, 備註: s.note || "",
    }))), `學生名冊`);

    XLSX.writeFile(wb, `早延托月報表_${month}.xlsx`);
    toast.success("已匯出月報表 Excel");
  }

  return (
    <Shell>
      <PageHeader
        title="月統計報表 / Excel 匯出"
        subtitle="每月出席、早延托、體溫綜合報表"
        action={
          <div className="flex items-center gap-2">
            <input type="month" className="input-neon" value={month} onChange={e => setMonth(e.target.value)} />
            <NeonButton variant="magenta" onClick={exportMonthly}>匯出月報表</NeonButton>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Stat label="本月出席人次" value={totals.present} accent="cyan" />
        <Stat label="本月請假" value={totals.leave} accent="amber" />
        <Stat label="本月缺席" value={totals.absent} accent="magenta" />
        <Stat label="本月早托" value={totals.early} accent="violet" />
        <Stat label="本月延托" value={totals.extended} accent="violet" />
      </div>

      <Card>
        <h2 className="text-lg font-semibold mb-4">{month} 學生彙整</h2>
        <div className="overflow-x-auto">
          <table className="table-neon">
            <thead>
              <tr>{Object.keys(perStudent[0] || { 姓名: "" }).map(k => <th key={k}>{k}</th>)}</tr>
            </thead>
            <tbody>
              {perStudent.map((r, i) => (
                <tr key={i}>{Object.values(r).map((v, j) => <td key={j}>{v === "" || v == null ? "—" : String(v)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Shell>
  );
}

function avg(arr: number[]) {
  if (!arr.length) return "";
  return (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1);
}
