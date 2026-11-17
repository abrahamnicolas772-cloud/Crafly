"use client";

import { ProfileAvatar } from "@/components/profile/ProfileAvatar";

export function ClientAvatar({
  email,
  name,
  src,
  size = 40,
}: {
  email: string;
  name: string;
  src?: string | null;
  size?: number;
}) {
  return <ProfileAvatar email={email} name={name} src={src} size={size} role="client" />;
}
