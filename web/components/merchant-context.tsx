"use client";

import { MOCK_MERCHANT } from "@/lib/mock";
import type { MerchantUser } from "@/lib/types";
import { createContext, useContext } from "react";

const MerchantContext = createContext<MerchantUser>(MOCK_MERCHANT);

export function MerchantProvider({
  merchant,
  children,
}: {
  merchant: MerchantUser;
  children: React.ReactNode;
}) {
  return <MerchantContext.Provider value={merchant}>{children}</MerchantContext.Provider>;
}

export function useMerchant() {
  return useContext(MerchantContext);
}
