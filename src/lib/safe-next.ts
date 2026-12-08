/** Only allow same-site relative paths after sign-in ("/share", not "//evil.com"). */
export function safeNext(next: string | null | undefined, fallback = "/map"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
