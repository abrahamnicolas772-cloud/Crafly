"use client";

import { DashPageHeading } from "@/components/dash/DashFrame";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { CLIENT_PROFILE } from "@/lib/mock-client";
import type { SessionUser } from "@/lib/mock-auth";

export function ClientSettings({ user }: { user: SessionUser }) {
  const t = useAppCopy();
  return (
    <div>
      <DashPageHeading tone="client" kicker={t.clientAccount.kicker} title={t.clientAccount.title} />
      <section className="max-w-xl rounded-2xl border border-white/[0.07] bg-white/[0.035] p-6">
        <div className="flex items-center gap-4">
          <ProfileAvatar email={user.email} name={user.name} role="client" size={56} />
          <div>
            <p className="font-poppins text-lg font-semibold">{user.name}</p>
            <p className="text-sm text-white/45">{user.email}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-white/40">{t.clientAccount.plan}</dt>
            <dd className="mt-1 text-sm">{CLIENT_PROFILE.plan}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-white/40">{t.clientAccount.role}</dt>
            <dd className="mt-1 text-sm">{t.clientAccount.roleValue}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
