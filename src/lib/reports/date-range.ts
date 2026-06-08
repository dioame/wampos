export type DatePreset = "today" | "yesterday" | "week" | "month" | "custom";

export interface DateRangeValue {
  preset: DatePreset;
  from: string;
  to: string;
  label: string;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** ISO bounds for SQL: inclusive start, exclusive end (next midnight). */
export function toSqlRange(fromDate: Date, toDate: Date): { from: string; to: string } {
  const from = startOfDay(fromDate).toISOString();
  const to = addDays(startOfDay(toDate), 1).toISOString();
  return { from, to };
}

export function rangeFromPreset(preset: DatePreset, customFrom?: string, customTo?: string): DateRangeValue {
  const now = new Date();

  if (preset === "today") {
    const { from, to } = toSqlRange(now, now);
    return { preset, from, to, label: "Today" };
  }

  if (preset === "yesterday") {
    const y = addDays(now, -1);
    const { from, to } = toSqlRange(y, y);
    return { preset, from, to, label: "Yesterday" };
  }

  if (preset === "week") {
    const start = addDays(now, -6);
    const { from, to } = toSqlRange(start, now);
    return { preset, from, to, label: "Last 7 days" };
  }

  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const { from, to } = toSqlRange(start, now);
    return { preset, from, to, label: "This month" };
  }

  const fromInput = customFrom ? new Date(customFrom + "T00:00:00") : now;
  const toInput = customTo ? new Date(customTo + "T00:00:00") : now;
  const { from, to } = toSqlRange(fromInput, toInput);
  const label =
    customFrom && customTo
      ? `${customFrom} – ${customTo}`
      : "Custom range";

  return { preset: "custom", from, to, label };
}

export function formatInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
