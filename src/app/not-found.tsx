import { DetailShell } from "@/components/layout/detail-shell";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <DetailShell>
      <EmptyState
        mood="curious"
        title="We couldn't find that"
        description="It may have been taken down, or the link is wrong. There's probably other food close by."
        action={<ButtonLink href="/map" arrow>See food nearby</ButtonLink>}
      />
    </DetailShell>
  );
}
