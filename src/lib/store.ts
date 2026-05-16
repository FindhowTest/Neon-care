// LocalStorage-backed state for the daycare check-in system.
import { useEffect, useState } from "react";

export type Student = {
  id: string;
  name: string;
  className: string;
  parent: string;
  phone: string;
  note?: string;
};

export type AttendanceStatus = "present" | "leave" | "absent";

export type DailyRecord = {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  arriveTime?: string; // HH:mm
  leaveTime?: string;
  earlyCare?: boolean; // 早托
  earlyCareTime?: string;
  extendedCare?: boolean; // 延托
  extendedCareTime?: string;
  temperature?: number;
  note?: string;
};

const KEY_STUDENTS = "dcc:students";
const KEY_RECORDS = "dcc:records";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write<T>(key: string, val: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(val));
  window.dispatchEvent(new CustomEvent("dcc:update"));
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function seed() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(KEY_STUDENTS)) return;
  const students: Student[] = [
    { id: uid(), name: "陳小明", className: "彩虹班", parent: "陳爸爸", phone: "0912-345-678" },
    { id: uid(), name: "林小花", className: "彩虹班", parent: "林媽媽", phone: "0922-111-222" },
    { id: uid(), name: "王小華", className: "星星班", parent: "王媽媽", phone: "0933-444-555" },
    { id: uid(), name: "李小美", className: "星星班", parent: "李爸爸", phone: "0955-666-777" },
  ];
  write(KEY_STUDENTS, students);
  write(KEY_RECORDS, [] as DailyRecord[]);
}

export function getStudents(): Student[] { return read<Student[]>(KEY_STUDENTS, []); }
export function setStudents(s: Student[]) { write(KEY_STUDENTS, s); }
export function getRecords(): DailyRecord[] { return read<DailyRecord[]>(KEY_RECORDS, []); }
export function setRecords(r: DailyRecord[]) { write(KEY_RECORDS, r); }

export function upsertStudent(s: Student) {
  const list = getStudents();
  const i = list.findIndex(x => x.id === s.id);
  if (i >= 0) list[i] = s; else list.push(s);
  setStudents(list);
}
export function deleteStudent(id: string) {
  setStudents(getStudents().filter(s => s.id !== id));
  setRecords(getRecords().filter(r => r.studentId !== id));
}

export function upsertRecord(r: DailyRecord) {
  const list = getRecords();
  // unique per (studentId, date)
  const i = list.findIndex(x => x.studentId === r.studentId && x.date === r.date);
  if (i >= 0) list[i] = { ...list[i], ...r, id: list[i].id };
  else list.push(r);
  setRecords(list);
}
export function deleteRecord(id: string) {
  setRecords(getRecords().filter(r => r.id !== id));
}

export function useDccData() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    seed();
    setTick(t => t + 1);
    const h = () => setTick(t => t + 1);
    window.addEventListener("dcc:update", h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener("dcc:update", h);
      window.removeEventListener("storage", h);
    };
  }, []);
  return {
    tick,
    students: getStudents(),
    records: getRecords(),
  };
}

export function todayStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function nowTime() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}
