import { StudioFallback, StudioPageShell } from "@/components/studio/StudioPageShell";
import { StudioWorkspace } from "@/components/studio/StudioWorkspace";
import { Suspense } from "react";

export default function StudioPage() {
  return (
    <StudioPageShell>
      <Suspense fallback={<StudioFallback />}>
        <StudioWorkspace />
      </Suspense>
    </StudioPageShell>
  );
}
