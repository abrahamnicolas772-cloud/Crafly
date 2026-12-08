import { AdminMerchantDetail } from "@/components/admin/AdminMerchantDetail";
import { getAdminTenantAction } from "@/lib/admin-actions";
import { notFound } from "next/navigation";

export default async function AdminMerchantPage({ params }: { params: { id: string } }) {
  const result = await getAdminTenantAction(params.id);
  if (!result.data) notFound();
  return <AdminMerchantDetail tenant={result.data} />;
}
