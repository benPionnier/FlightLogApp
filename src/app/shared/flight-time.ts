/** Flight times are handled as whole minutes, and only formatted for display. */

/** 12184 -> "203h04" */
export function formatFlightTime(minutes: number): string {
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

/** "1:05" or "1h05" -> 65. Returns null when the text is not a valid flight time. */
export function parseFlightTime(text: string): number | null {
  const match = /^\s*(\d+)[:h]([0-5]\d)\s*$/i.exec(text);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}
