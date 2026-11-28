// All day boundaries are IST (UTC+5:30, no DST).
const IST_OFFSET_MS = 5.5 * 3600_000;
export const EXAM_DATE = '2027-05-23';

/** 'YYYY-MM-DD' of the IST calendar day containing ts. */
export function istDate(ts: number): string {
  return new Date(ts + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function dayNumber(isoDate: string): number {
  return Math.round(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);
}

/** Whole IST days from today until exam day (0 on exam day, negative after). */
export function daysUntilExam(now: number, exam = EXAM_DATE): number {
  return dayNumber(exam) - dayNumber(istDate(now));
}

export function previousIstDate(isoDate: string): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}
