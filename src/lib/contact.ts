// How people reach the FridgeMap team. NEXT_PUBLIC_CONTACT_EMAIL overrides the default
// address (handy if it changes); without it the default below is used.

const DEFAULT_CONTACT_EMAIL = "webvergy@gmail.com";
const email: string | null = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;

export const CONTACT_EMAIL: string | null = email;

/** Where "contact the FridgeMap team" links go. A mailto link with a subject when an address is set. */
export function contactHref(subject?: string): string {
  if (!email) return "/about#contact";
  return subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;
}
