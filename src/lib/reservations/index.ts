import { CONTACT_EMAIL } from "@/lib/contact";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

export type Reservation = Database["public"]["Tables"]["reservations"]["Row"];
export type PickupDetails = Database["public"]["Functions"]["get_pickup_details"]["Returns"][number];

export const MAX_PORTIONS_PER_RESERVATION = 4;

/** Error codes raised by reserve_portions / cancel_reservation / mark_all_gone, in plain words. */
export function reservationErrorMessage(code: string | undefined): string {
  switch (code) {
    case "not_authenticated":
      return "Please sign in again to reserve.";
    case "blocked":
      return `Your account can't reserve right now. If you think this is a mistake, contact us at ${CONTACT_EMAIL}.`;
    case "not_enough_portions":
      return "Someone just reserved the last of it. Try fewer portions.";
    case "already_reserved":
      return "You've already reserved here.";
    case "post_not_active":
      return "This pickup has ended or is all gone.";
    case "own_post":
      return "This is your own post.";
    case "invalid_portions":
      return `You can reserve 1 to ${MAX_PORTIONS_PER_RESERVATION} portions.`;
    case "demo_post":
      return "This is an example post. There's no real food here, so it can't be reserved.";
    case "not_found":
      return "We couldn't find that any more. It may have been removed.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export class ReservationError extends Error {
  constructor(public code: string | undefined) {
    super(reservationErrorMessage(code));
  }
}

function codeOf(message: string | undefined) {
  return message && /^[a-z_]+$/.test(message) ? message : undefined;
}

export async function reservePortions(postId: string, portions: number): Promise<Reservation> {
  const { data, error } = await createClient().rpc("reserve_portions", { p_post_id: postId, p_portions: portions });
  if (error || !data) throw new ReservationError(codeOf(error?.message));
  return data as Reservation;
}

export async function cancelReservation(postId: string): Promise<void> {
  const { error } = await createClient().rpc("cancel_reservation", { p_post_id: postId });
  if (error) throw new ReservationError(codeOf(error.message));
}

export async function markAllGone(postId: string): Promise<void> {
  const { error } = await createClient().rpc("mark_all_gone", { p_post_id: postId });
  if (error) throw new ReservationError(codeOf(error.message));
}

/** Move the end of the pickup window. The database keeps it within 8 hours of now. */
export async function extendPost(postId: string, endsAt: string): Promise<void> {
  const { error } = await createClient().rpc("update_post", { p_post_id: postId, p_ends_at: endsAt });
  if (error) throw new ReservationError(codeOf(error.message));
}

/** The signed-in person's active reservation for a post, or null. */
export async function fetchMyReservation(postId: string, userId: string): Promise<Reservation | null> {
  const { data, error } = await createClient()
    .from("reservations")
    .select("*")
    .eq("post_id", postId)
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Exact address for the author or someone who reserved; the public pin for everyone else. */
export async function fetchPickupDetails(postId: string): Promise<PickupDetails | null> {
  const { data, error } = await createClient().rpc("get_pickup_details", { p_post_id: postId });
  if (error) throw new Error(error.message);
  return data?.[0] ?? null;
}
