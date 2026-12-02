/** Date helpers for demo seed content – everything is relative to "now" so the demo never looks stale. */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
export function daysFromToday(n: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
export function daysAgo(n: number, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, (n * 17) % 60, 0, 0);
  return d.toISOString();
}
export function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3_600_000).toISOString();
}
