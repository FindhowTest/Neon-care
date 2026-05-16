import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Shell, PageHeader, Card, NeonButton } from "@/components/Shell";
import { useDccData, upsertStudent, deleteStudent, getStudents, setStudents, uid, type Student } from "@/lib/store";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export const Route = createFileRoute("/students")({ component: StudentsPage });

const empty: Student = { id: "", name: "", className: "", parent: "", phone: "", note: "" };

type PreviewRow = { row: Student; action: "新增" | "更新"; matchedId?: string };

function StudentsPage() {
  const { students } = useDccData();
  const [form, setForm] = useState<Student>(empty);
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const fileRef = useRef<HTMLInputElement>(null);

  const list = students.filter(s =>
    !q || s.name.includes(q) || s.className.includes(q) || s.parent.includes(q) || s.phone.includes(q)
  );

  function submit() {
    if (!form.name.trim()) return toast.error("請輸入姓名");
    const s = { ...form, id: form.id || uid() };
    upsertStudent(s);
    toast.success(form.id ? "已更新學生資料" : "已新增學生");
    setForm(empty);
  }

  function downloadTemplate() {
    const ws = XLSX.utils.json_to_sheet([
      { 姓名: "陳小明", 班級: "彩虹班", 家長: "陳爸爸", 電話: "0912-345-678", 備註: "" },
      { 姓名: "林小花", 班級: "彩虹班", 家長: "林媽媽", 電話: "0922-111-222", 備註: "對花生過敏" },
    ]);
    ws["!cols"] = [{ wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 24 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "學生名單");
    XLSX.writeFile(wb, "學生名單_範本.xlsx");
  }

  function exportCurrent() {
    const ws = XLSX.utils.json_to_sheet(students.map(s => ({
      姓名: s.name, 班級: s.className, 家長: s.parent, 電話: s.phone, 備註: s.note || "",
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "學生名單");
    XLSX.writeFile(wb, `學生名單_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("已匯出目前名單");
  }

  async function handleFile(file: File) {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });
      if (!rows.length) return toast.error("檔案中沒有資料");

      const existing = getStudents();
      const parsed: PreviewRow[] = [];
      const seen = new Set<string>();

      for (const r of rows) {
        const name = String(pick(r, ["姓名", "name", "Name"]) || "").trim();
        if (!name) continue;
        const className = String(pick(r, ["班級", "class", "className"]) || "").trim();
        const parent = String(pick(r, ["家長", "parent", "Parent"]) || "").trim();
        const phone = String(pick(r, ["電話", "聯絡電話", "phone", "Phone"]) || "").trim();
        const note = String(pick(r, ["備註", "note", "Note"]) || "").trim();
        const key = `${name}|${className}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const matched = existing.find(s => s.name === name && (!className || s.className === className));
        parsed.push({
          row: { id: matched?.id || "", name, className, parent, phone, note },
          action: matched ? "更新" : "新增",
          matchedId: matched?.id,
        });
      }
      if (!parsed.length) return toast.error("找不到有效資料（需有「姓名」欄位）");
      setPreview(parsed);
      toast.success(`已解析 ${parsed.length} 筆，請確認後匯入`);
    } catch (e) {
      console.error(e);
      toast.error("讀檔失敗，請確認檔案格式（.xlsx / .csv）");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function confirmImport() {
    if (!preview) return;
    if (importMode === "replace") {
      if (!confirm("覆蓋模式會清除所有現有學生資料，確定？")) return;
      const next: Student[] = preview.map(p => ({ ...p.row, id: uid() }));
      setStudents(next);
    } else {
      const list = getStudents();
      for (const p of preview) {
        const s: Student = { ...p.row, id: p.matchedId || uid() };
        const i = list.findIndex(x => x.id === s.id);
        if (i >= 0) list[i] = s; else list.push(s);
      }
      setStudents(list);
    }
    const added = preview.filter(p => p.action === "新增").length;
    const updated = preview.filter(p => p.action === "更新").length;
    toast.success(`匯入完成：新增 ${added}、更新 ${updated}`);
    setPreview(null);
  }

  function clearAll() {
    if (!confirm("確定刪除所有學生？相關紀錄也會一併移除。")) return;
    for (const s of getStudents()) deleteStudent(s.id);
    toast.success("已清空");
  }

  return (
    <Shell>
      <PageHeader
        title="學生基本資料"
        subtitle="管理園內學生名冊、家長聯絡資訊"
        action={
          <div className="flex flex-wrap gap-2">
            <NeonButton variant="violet" onClick={downloadTemplate}>下載匯入範本</NeonButton>
            <NeonButton onClick={() => fileRef.current?.click()}>匯入 Excel / CSV</NeonButton>
            <NeonButton variant="magenta" onClick={exportCurrent}>匯出名單</NeonButton>
            <input
              ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
          </div>
        }
      />

      {preview && (
        <Card className="mb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="text-lg font-semibold">匯入預覽 ({preview.length} 筆)</h2>
            <div className="flex items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={importMode === "merge"} onChange={() => setImportMode("merge")} />
                合併（依姓名+班級覆寫，新名單追加）
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={importMode === "replace"} onChange={() => setImportMode("replace")} />
                覆蓋（清空後全部匯入）
              </label>
            </div>
          </div>
          <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-lg border border-border">
            <table className="table-neon">
              <thead><tr><th>動作</th><th>姓名</th><th>班級</th><th>家長</th><th>電話</th><th>備註</th></tr></thead>
              <tbody>
                {preview.map((p, i) => (
                  <tr key={i}>
                    <td>
                      <span className="badge-pill" style={{ color: p.action === "新增" ? "oklch(0.85 0.18 200)" : "oklch(0.72 0.28 330)" }}>{p.action}</span>
                    </td>
                    <td className="font-medium">{p.row.name}</td>
                    <td>{p.row.className}</td>
                    <td>{p.row.parent}</td>
                    <td className="text-muted-foreground">{p.row.phone}</td>
                    <td className="text-muted-foreground">{p.row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 mt-4">
            <NeonButton onClick={confirmImport}>確認匯入</NeonButton>
            <NeonButton variant="violet" onClick={() => setPreview(null)}>取消</NeonButton>
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-[1fr,1.4fr] gap-5">
        <Card>
          <h2 className="text-lg font-semibold mb-4">{form.id ? "編輯學生" : "新增學生"}</h2>
          <div className="space-y-3">
            <Field label="姓名"><input className="input-neon" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="班級"><input className="input-neon" value={form.className} onChange={e => setForm({ ...form, className: e.target.value })} placeholder="例：彩虹班" /></Field>
            <Field label="家長"><input className="input-neon" value={form.parent} onChange={e => setForm({ ...form, parent: e.target.value })} /></Field>
            <Field label="聯絡電話"><input className="input-neon" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="備註"><textarea className="input-neon" rows={3} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></Field>
            <div className="flex flex-wrap gap-2 pt-2">
              <NeonButton onClick={submit}>{form.id ? "更新" : "新增"}</NeonButton>
              {form.id && <NeonButton variant="violet" onClick={() => setForm(empty)}>取消</NeonButton>}
              {!form.id && students.length > 0 && (
                <button type="button" onClick={clearAll} className="ml-auto text-xs text-pink-300 hover:text-pink-100">清空所有學生</button>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
            <h2 className="text-lg font-semibold">名冊 ({list.length}/{students.length})</h2>
            <input className="input-neon max-w-xs" placeholder="搜尋姓名 / 班級 / 家長 / 電話" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div className="overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="table-neon">
              <thead><tr><th>姓名</th><th>班級</th><th>家長</th><th>電話</th><th></th></tr></thead>
              <tbody>
                {list.map(s => (
                  <tr key={s.id}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.className}</td>
                    <td>{s.parent}</td>
                    <td className="text-muted-foreground">{s.phone}</td>
                    <td className="text-right whitespace-nowrap">
                      <button className="text-cyan-300 hover:text-cyan-100 text-sm mr-3" onClick={() => setForm(s)}>編輯</button>
                      <button className="text-pink-300 hover:text-pink-100 text-sm" onClick={() => { if (confirm(`刪除 ${s.name}？相關紀錄將一併移除`)) { deleteStudent(s.id); toast.success("已刪除"); } }}>刪除</button>
                    </td>
                  </tr>
                ))}
                {list.length === 0 && <tr><td colSpan={5} className="text-center text-muted-foreground py-8">尚無資料，可使用上方「匯入 Excel / CSV」快速建立</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </Shell>
  );
}

function pick(obj: Record<string, unknown>, keys: string[]) {
  for (const k of keys) if (obj[k] != null && obj[k] !== "") return obj[k];
  return "";
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      {children}
    </label>
  );
}
