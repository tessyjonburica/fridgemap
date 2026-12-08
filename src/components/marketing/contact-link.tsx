import Link from "next/link";
import { CONTACT_EMAIL, contactHref } from "@/lib/contact";

/** "email us at x" when an address is set, otherwise a link to the contact section on /about. */
export function ContactLink({ subject, children }: { subject?: string; children?: React.ReactNode }) {
  if (CONTACT_EMAIL) {
    return <a href={contactHref(subject)}>{children ?? CONTACT_EMAIL}</a>;
  }
  return <Link href="/about#contact">{children ?? "contact the FridgeMap team"}</Link>;
}
