"use client";

import { createContext, useContext, type ReactNode } from "react";

const AuthHintContext = createContext(false);

export function AuthHintProvider({
  signedIn,
  children,
}: {
  signedIn: boolean;
  children: ReactNode;
}) {
  return <AuthHintContext.Provider value={signedIn}>{children}</AuthHintContext.Provider>;
}

export function useSignedIn() {
  return useContext(AuthHintContext);
}
