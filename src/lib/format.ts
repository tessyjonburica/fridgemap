// Small, friendly formatters used across the UI.

/** "1.2 km" / "350 m" — rounded so it reads naturally. */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return `${Math.max(50, Math.round(meters / 50) * 50)} m`;
  if (meters < 10_000) return `${(meters / 1000).toFixed(1).replace(/\.0$/, "")} km`;
  return `${Math.round(meters / 1000)} km`;
}

/** Rough walking time at ~4.8 km/h. */
export function formatWalk(meters: number): string {
  const minutes = Math.max(1, Math.round(meters / 80));
  if (minutes < 60) return `${minutes} min walk`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min walk`;
}

export type TimeLeft = {
  /** Whole minutes remaining (0 when ended). */
  minutes: number;
  ended: boolean;
  /** Under 45 minutes left. */
  endingSoon: boolean;
  /** "Ends in 1h 20m", "Ends in 12 min", "Ended". */
  label: string;
};

export function timeLeft(endsAt: string | Date, now: number = Date.now()): TimeLeft {
  const end = typeof endsAt === "string" ? Date.parse(endsAt) : endsAt.getTime();
  const minutes = Math.max(0, Math.floor((end - now) / 60_000));
  const ended = end <= now;
  let label: string;
  if (ended) label = "Ended";
  else if (minutes < 1) label = "Ends in under a minute";
  else if (minutes < 60) label = `Ends in ${minutes} min`;
  else {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    label = m === 0 ? `Ends in ${h}h` : `Ends in ${h}h ${m}m`;
  }
  return { minutes, ended, endingSoon: !ended && minutes < 45, label };
}

/** "Posted 5 min ago" style. */
export function timeAgo(date: string | Date, now: number = Date.now()): string {
  const t = typeof date === "string" ? Date.parse(date) : date.getTime();
  const minutes = Math.max(0, Math.round((now - t) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

/** Freshness bucket used for pin and card colours. */
export function freshness(createdAt: string, endsAt: string, now: number = Date.now()) {
  const left = timeLeft(endsAt, now);
  if (left.ended) return "gone" as const;
  if (left.endingSoon) return "soon" as const;
  const ageMin = (now - Date.parse(createdAt)) / 60_000;
  return ageMin < 60 ? ("fresh" as const) : ("active" as const);
}
