// Date & time helpers. All dates are local-time strings: "YYYY-MM-DD" / "HH:MM".

export const pad = (n: number) => String(n).padStart(2, '0');

export function todayStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function nowTime(d: Date = new Date()): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Default new-task time: one hour from now, rounded up to 5 minutes. */
export function defaultTaskTime(d: Date = new Date()): string {
  const next = new Date(d.getTime() + 60 * 60_000);
  next.setMinutes(Math.ceil(next.getMinutes() / 5) * 5, 0, 0);
  return nowTime(next);
}

/**
 * Combine "YYYY-MM-DD" + "HH:MM" into a local Date, or null when invalid.
 * Strict: rejects impossible dates like 2026-02-30.
 */
export function dateToISO(dateStr: string, timeStr: string): Date | null {
  if (!dateStr || !timeStr) return null;
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const tm = /^(\d{2}):(\d{2})$/.exec(timeStr);
  if (!dm || !tm) return null;
  const d = new Date(`${dateStr}T${timeStr}`);
  if (Number.isNaN(d.getTime())) return null;
  if (
    d.getFullYear() !== Number(dm[1]) ||
    d.getMonth() + 1 !== Number(dm[2]) ||
    d.getDate() !== Number(dm[3])
  ) {
    return null;
  }
  return d;
}

export function isPast(dateStr: string, timeStr: string, now: Date = new Date()): boolean {
  const d = dateToISO(dateStr, timeStr);
  return d ? d < now : false;
}

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return todayStr(new Date(y, m - 1, d + n));
}

export function isDateStr(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() + 1 === mo && dt.getDate() === d;
}

export function isTimeStr(value: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function fmtDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${WD[dt.getDay()]}, ${MO[m - 1]} ${d}, ${y}`;
}

export function fmtDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-').map(Number);
  return `${MO[m - 1]} ${d}`;
}

export function fmtTime12(timeStr: string): string {
  if (!timeStr) return '';
  const [h0, m] = timeStr.split(':').map(Number);
  const ap = h0 >= 12 ? 'PM' : 'AM';
  const h = h0 % 12 || 12;
  return `${h}:${pad(m)} ${ap}`;
}

export function relativeDay(dateStr: string, today: string = todayStr()): string {
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, 1)) return 'Tomorrow';
  if (dateStr === addDays(today, -1)) return 'Yesterday';
  return fmtDate(dateStr);
}

export function timeUntil(due: Date, now: Date = new Date()): string {
  const mins = Math.round((due.getTime() - now.getTime()) / 60_000);
  if (mins < 1) return 'in <1 min';
  if (mins < 60) return `in ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `in ${hrs}h ${mins % 60}m`;
  return `in ${Math.floor(hrs / 24)}d`;
}

export function dateFromStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

export function timeStrFromDate(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dateStrFromDate(d: Date): string {
  return todayStr(d);
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning.';
  if (h < 18) return 'Good afternoon.';
  return 'Good evening.';
}
