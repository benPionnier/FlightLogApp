/** "yyyy-MM-dd" -> local Date (avoids the UTC shift of new Date("yyyy-MM-dd")). */
export function toDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Local Date -> "yyyy-MM-dd" (toISOString would shift the day across time zones). */
export function toIsoDate(date: Date | null): string {
  if (!date) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
