/**
 * Format a date as relative time (e.g. "2 min ago", "3 hours ago").
 * Shared across public app, admin panel, and any consumer.
 *
 * @param date - Date string or Date object
 * @param labels - Optional i18n labels. Falls back to English if not provided.
 */
export interface FormatTimeAgoLabels {
  justNow?: string;
  minuteAgo?: string;
  minutesAgo?: string;
  hourAgo?: string;
  hoursAgo?: string;
  dayAgo?: string;
  daysAgo?: string;
}

const DEFAULT_LABELS: Required<FormatTimeAgoLabels> = {
  justNow: "Just now",
  minuteAgo: "1 min ago",
  minutesAgo: "{{count}} min ago",
  hourAgo: "1 hour ago",
  hoursAgo: "{{count}} hours ago",
  dayAgo: "1 day ago",
  daysAgo: "{{count}} days ago",
};

export function formatTimeAgo(
  date: string | Date,
  labels?: Partial<FormatTimeAgoLabels>,
): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  const L = { ...DEFAULT_LABELS, ...labels };
  const interpolate = (template: string, count: number) =>
    template.replace(/\{\{count\}\}/g, String(count));

  if (diffMs < 0) return L.justNow;
  if (diffMins < 1) return L.justNow;
  if (diffMins < 60)
    return diffMins === 1 ? L.minuteAgo : interpolate(L.minutesAgo, diffMins);
  if (diffHours < 24)
    return diffHours === 1 ? L.hourAgo : interpolate(L.hoursAgo, diffHours);
  if (diffDays < 30)
    return diffDays === 1 ? L.dayAgo : interpolate(L.daysAgo, diffDays);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}
