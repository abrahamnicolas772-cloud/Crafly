import { StudioFallback, StudioPageShell } from "@/components/studio/StudioPageShell";
import { StudioWorkspace } from "@/components/studio/StudioWorkspace";
import { StudioAccessNotice } from "@/components/studio/StudioAccessNotice";
import { Suspense } from "react";

export default function StudioPage() {
  return (
    <StudioPageShell>
      <Suspense fallback={<StudioFallback />}>
        <StudioAccessNotice><StudioWorkspace /></StudioAccessNotice>
      </Suspense>
    </StudioPageShell>
  );
}
