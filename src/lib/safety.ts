import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

export type ReportReason = Database["public"]["Enums"]["report_reason"];
export type AccountStatus = Database["public"]["Functions"]["my_account_status"]["Returns"][number];

/** Order shown on the report sheet. One tap on a reason sends the report. */
export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: "no_food", label: "No food there", hint: "I went and there was nothing" },
  { value: "unsafe", label: "Looks unsafe to eat", hint: "Spoiled, badly stored or risky" },
  { value: "spam", label: "Spam or a scam", hint: "Selling, fake or asking for money" },
  { value: "offensive", label: "Offensive", hint: "Rude words or pictures" },
  { value: "other", label: "Something else", hint: "Anything else that's wrong" },
];

export const REPORT_REASON_LABEL: Record<ReportReason, string> = Object.fromEntries(
  REPORT_REASONS.map((r) => [r.value, r.label]),
) as Record<ReportReason, string>;

export function codeOf(message: string | undefined) {
  return message && /^[a-z_]+$/.test(message) ? message : undefined;
}

export function reportErrorMessage(code: string | undefined): string {
  switch (code) {
    case "not_authenticated":
      return "Please sign in again to report.";
    case "blocked":
      return "Your account can't send reports right now.";
    case "own_post":
      return "This is your own post. You can mark it All gone instead.";
    case "not_found":
      return "This post has already been taken down.";
    default:
      return "We couldn't send that. Please try again.";
  }
}

export class SafetyError extends Error {
  constructor(
    public code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

/** Sends a report. Reporting the same post twice is fine and counts once. */
export async function reportPost(postId: string, reason: ReportReason): Promise<"reported" | "already_reported"> {
  const { data, error } = await createClient().rpc("report_post", { p_post_id: postId, p_reason: reason });
  if (error) {
    const code = codeOf(error.message);
    throw new SafetyError(code, reportErrorMessage(code));
  }
  return data === "already_reported" ? "already_reported" : "reported";
}

/** The reason the signed-in person gave, if they've reported this post. */
export async function fetchMyReport(postId: string, userId: string): Promise<ReportReason | null> {
  const { data } = await createClient()
    .from("reports")
    .select("reason")
    .eq("post_id", postId)
    .eq("reporter_id", userId)
    .maybeSingle();
  return data?.reason ?? null;
}

export async function fetchAccountStatus(): Promise<AccountStatus | null> {
  const { data, error } = await createClient().rpc("my_account_status");
  if (error) throw new Error(error.message);
  return data?.[0] ?? null;
}

export const BLOCKED_TITLE = "Your account is paused";
export const BLOCKED_BODY =
  "Someone on the FridgeMap team paused this account after reports, so it can't share food, reserve or suggest spots for now. You can still browse the map. If you think this is a mistake, contact the FridgeMap team and we'll take another look.";

/** "Tomorrow at 9:15 AM" style time for when the daily limit lifts. */
export function limitLiftsAt(iso: string, now = Date.now()): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const sameDay = new Date(now).toDateString() === d.toDateString();
  return sameDay ? `today at ${time}` : `tomorrow at ${time}`;
}
