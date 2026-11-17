import { AdminMerchantDetail } from "@/components/admin/AdminMerchantDetail";
import { getAdminMerchant } from "@/lib/mock-admin";
import { notFound } from "next/navigation";

export default function AdminMerchantPage({ params }: { params: { id: string } }) {
  const merchant = getAdminMerchant(params.id);
  if (!merchant) notFound();
  return <AdminMerchantDetail merchant={merchant} />;
}
