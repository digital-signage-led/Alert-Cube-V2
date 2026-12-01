/**
 * Proration engine — REQUIRED to implement.
 * Formal contract terms are OPEN; do not treat sample numbers as production policy.
 * Amounts use integer yen to avoid float error.
 */

export interface ProrationInput {
  monthlyYen: number;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;
  /** days in the month used as divisor when calendar mode */
  monthDayCount: number;
  dayCountMode: 'calendar' | 'fixed30';
  fixedDays: number;
  includeStart: boolean;
  includeEnd: boolean;
}

export interface ProrationResult {
  days: number;
  amountYen: number;
  divisor: number;
  note: string;
}

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Inclusive/exclusive day count between two YMD dates. */
export function countDays(
  startYmd: string,
  endYmd: string,
  includeStart: boolean,
  includeEnd: boolean,
): number {
  const a = parseYmd(startYmd);
  const b = parseYmd(endYmd);
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
  if (diff < 0) return 0;
  let days = diff;
  if (includeStart && includeEnd) days = diff + 1;
  else if (!includeStart && !includeEnd) days = Math.max(0, diff - 1);
  else if (!includeStart && includeEnd) days = diff;
  else days = diff; // includeStart && !includeEnd
  return Math.max(0, days);
}

export function prorate(input: ProrationInput): ProrationResult {
  const days = countDays(
    input.periodStart,
    input.periodEnd,
    input.includeStart,
    input.includeEnd,
  );
  const divisor =
    input.dayCountMode === 'fixed30' ? input.fixedDays : input.monthDayCount;
  if (divisor <= 0 || days <= 0) {
    return {
      days,
      amountYen: 0,
      divisor,
      note: '対象日数または除数が不正のため 0円（確定禁止対象）',
    };
  }
  // integer division with rounding half-up on remainder
  const raw = (input.monthlyYen * days) / divisor;
  const amountYen = Math.round(raw);
  return {
    days,
    amountYen,
    divisor,
    note: `仮計算: ${input.monthlyYen} ÷ ${divisor} × ${days} = ${amountYen}（正式条件は未確定）`,
  };
}

/** Spec sample: Nov 10–25 inclusive, 30 calendar days, 30000 → 16000 */
export function specSampleNovember(): ProrationResult {
  return prorate({
    monthlyYen: 30000,
    periodStart: '2025-11-10',
    periodEnd: '2025-11-25',
    monthDayCount: 30,
    dayCountMode: 'calendar',
    fixedDays: 30,
    includeStart: true,
    includeEnd: true,
  });
}
