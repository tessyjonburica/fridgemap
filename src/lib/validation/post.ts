import { CONTACT_EMAIL } from "@/lib/contact";
import { z } from "zod";
import { FOOD_TAGS, FOOD_TAG_META, type FoodTag } from "@/lib/food";

// One schema for the share form (browser) and the createPost action (server).
// The database checks the same rules again in create_post().

/** Pickup window choices, in minutes (30 minutes to 8 hours). */
export const WINDOW_OPTIONS = [30, 60, 120, 180, 240, 360, 480] as const;
export const DEFAULT_WINDOW = 120;

export const LIMITS = {
  titleMin: 3,
  titleMax: 80,
  noteMax: 300,
  areaMax: 80,
  addressMax: 200,
  instructionsMax: 300,
  portionsMax: 500,
  tagsMax: 6,
} as const;

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).optional().or(z.literal(""));

export const postSchema = z.object({
  tags: z
    .array(z.enum(FOOD_TAGS))
    .min(1, "Pick at least one kind of food")
    .max(LIMITS.tagsMax, `Pick up to ${LIMITS.tagsMax}`),
  title: z
    .string()
    .trim()
    .min(LIMITS.titleMin, "Give it a short name, like “Jollof rice and chicken”")
    .max(LIMITS.titleMax, `Keep the name under ${LIMITS.titleMax} characters`),
  portions: z
    .number({ message: "How many portions?" })
    .int("Whole portions only")
    .min(1, "At least 1 portion")
    .max(LIMITS.portionsMax, `Up to ${LIMITS.portionsMax} portions`),
  note: optionalText(LIMITS.noteMax, `Keep the note under ${LIMITS.noteMax} characters`),
  windowMinutes: z.number().int().min(30).max(480),
  lat: z.number({ message: "Choose where to pick it up" }).min(-90).max(90),
  lng: z.number({ message: "Choose where to pick it up" }).min(-180).max(180),
  locationMode: z.enum(["exact", "approximate"]),
  areaLabel: optionalText(LIMITS.areaMax, `Keep the area name under ${LIMITS.areaMax} characters`),
  exactAddress: optionalText(LIMITS.addressMax, `Keep the address under ${LIMITS.addressMax} characters`),
  pickupInstructions: optionalText(
    LIMITS.instructionsMax,
    `Keep the instructions under ${LIMITS.instructionsMax} characters`,
  ),
  photoPath: z.string().max(200).nullable().optional(),
  safetyConfirmed: z.literal(true, { message: "Please confirm the food is safe to share" }),
});

export type PostInput = z.infer<typeof postSchema>;

/** Fields checked before each step of the share flow can move on. */
export const STEP_FIELDS = [
  ["tags", "title", "portions", "note"],
  ["windowMinutes", "safetyConfirmed"],
  ["lat", "lng", "locationMode", "areaLabel", "exactAddress", "pickupInstructions"],
] as const satisfies readonly (readonly (keyof PostInput)[])[];

/** A friendly default title from the chosen tags: "Rice & Cooked meal". */
export function titleFromTags(tags: readonly FoodTag[]): string {
  const labels = tags.filter((t) => t !== "other").map((t) => FOOD_TAG_META[t].label);
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  const [first, ...rest] = labels.slice(0, 3);
  return [first, ...rest.map((l) => l.toLowerCase())].join(", ").replace(/, ([^,]*)$/, " & $1");
}

export function windowLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = minutes / 60;
  return `${h} ${h === 1 ? "hour" : "hours"}`;
}

/** Error codes raised by create_post(), in plain words. */
export function postErrorMessage(code: string | undefined): string {
  switch (code) {
    case "not_authenticated":
      return "Please sign in again to share food.";
    case "blocked":
      return `Your account can't post right now. If you think this is a mistake, contact us at ${CONTACT_EMAIL}.`;
    case "rate_limited":
      return "You've shared 5 times in the last 24 hours, which is the daily limit. Thank you! Try again tomorrow.";
    case "invalid_window":
      return "The pickup window must be between 30 minutes and 8 hours.";
    case "invalid_location":
      return "Choose where to pick the food up.";
    case "invalid_photo":
      return "That photo didn't upload properly. Remove it and try again.";
    default:
      return "Something went wrong while posting. Please try again.";
  }
}
