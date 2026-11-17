"use client";

import { useAppCopy } from "@/components/landing/LandingLocale";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MERCHANT_ORDERS, type MerchantChannel, type MerchantOrderStatus } from "@/lib/mock-merchant";
import { cn } from "@/lib/cn";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { MerchantToast, useMerchantToast } from "./MerchantToast";

const CHANNEL_BADGE: Record<MerchantChannel, string> = {
  shopify: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  tiktok: "border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-100",
  walmart: "border-sky-400/30 bg-sky-400/10 text-sky-100",
};

const CHANNEL_LABEL: Record<MerchantChannel, string> = {
  shopify: "Shopify",
  tiktok: "TikTok",
  walmart: "Walmart",
};

export function MerchantOrders() {
  const [filter, setFilter] = useState<"all" | MerchantOrderStatus>("all");
  const { message, toast } = useMerchantToast();
  const t = useAppCopy();
  const filters: Array<{ id: "all" | MerchantOrderStatus; label: string }> = [
    { id: "all", label: t.merchantOrders.all },
    { id: "pending", label: t.merchantOrders.pending },
    { id: "downloaded", label: t.merchantOrders.downloaded },
  ];

  const rows = useMemo(
    () => MERCHANT_ORDERS.filter((order) => (filter === "all" ? true : order.status === filter)),
    [filter],
  );

  function download(fileName: string) {
    const blob = new Blob([`Fichier de production mock — ${fileName}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    toast(t.merchantOrders.toast);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E11D48]">{t.merchantOrders.kicker}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{t.merchantOrders.title}</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm",
              filter === item.id
                ? "border-[#E11D48]/50 bg-[#E11D48]/15 text-white"
                : "border-white/10 bg-white/[0.03] text-white/65 hover:text-white",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/[0.10] bg-white/[0.035] backdrop-blur-xl">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>{t.merchantOrders.client}</TableHead>
              <TableHead>{t.merchantOrders.date}</TableHead>
              <TableHead>{t.merchantOrders.channel}</TableHead>
              <TableHead>{t.merchantOrders.status}</TableHead>
              <TableHead>{t.merchantOrders.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-medium">{order.id}</TableCell>
                <TableCell>{order.customer}</TableCell>
                <TableCell>{order.dateLabel}</TableCell>
                <TableCell>
                  <Badge className={CHANNEL_BADGE[order.channel]}>{CHANNEL_LABEL[order.channel]}</Badge>
                </TableCell>
                <TableCell>{order.status === "pending" ? t.merchantOrders.pending : t.merchantOrders.downloaded}</TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={() => download(order.fileName)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.merchantOrders.download}
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <MerchantToast message={message} />
    </div>
  );
}
