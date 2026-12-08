import { z } from "zod";
import type { SpotKind } from "@/lib/spots";

// One schema for the suggest-a-spot form and the suggestSpot action.
// suggest_spot() in the database checks the same rules again.

export const SPOT_KINDS: { value: SpotKind; label: string; hint: string }[] = [
  { value: "fridge", label: "Community fridge", hint: "A public fridge anyone can open" },
  { value: "food_bank", label: "Food bank", hint: "Hands out food parcels" },
  { value: "church", label: "Church or mosque", hint: "Regular food drive or pantry" },
  { value: "restaurant", label: "Shop or restaurant", hint: "Gives away end-of-day food" },
  { value: "other", label: "Something else", hint: "Any place with free food often" },
];

const optional = (max: number, message: string) => z.string().trim().max(max, message).optional().or(z.literal(""));

export const spotSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "What's the place called?")
    .max(80, "Keep the name under 80 characters"),
  kind: z.enum(["fridge", "food_bank", "church", "restaurant", "other"], { message: "What kind of place is it?" }),
  lat: z.number({ message: "Put the pin on the place" }).min(-90).max(90),
  lng: z.number({ message: "Put the pin on the place" }).min(-180).max(180),
  address: optional(200, "Keep the address under 200 characters"),
  areaLabel: optional(80, "Keep the area under 80 characters"),
  hoursText: optional(120, "Keep the hours under 120 characters"),
  description: optional(500, "Keep this under 500 characters"),
});

export type SpotInput = z.infer<typeof spotSchema>;

export function spotErrorMessage(code: string | undefined): string {
  switch (code) {
    case "not_authenticated":
      return "Please sign in again to suggest a spot.";
    case "blocked":
      return "Your account can't suggest spots right now.";
    case "rate_limited":
      return "You've suggested 3 spots today. Thank you! Try again tomorrow.";
    case "invalid_name":
      return "What's the place called?";
    case "invalid_location":
      return "Put the pin on the place.";
    default:
      return "Something went wrong. Please try again.";
  }
}
