"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StaffNav } from "@/components/layout/StaffNav";
import { ReceiptView } from "@/components/pos/ReceiptView";
import { SyncStatus } from "@/components/pos/SyncStatus";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store/auth-store";
import { useSalesHistory } from "@/hooks/use-sales-history";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function HistoryScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { sales } = useSalesHistory();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  if (!user) return null;

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-sm">
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-2">
        <div className="flex items-center gap-2">
          <Link href="/pos">
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <h1 className="text-xs font-semibold">Sales History</h1>
        </div>
        <div className="flex items-center gap-2">
          <StaffNav />
          <SyncStatus className="scale-90" />
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-auto bg-white">
        {sales.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">No sales yet</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>OR #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="hidden md:table-cell">Transaction</TableHead>
                <TableHead className="hidden sm:table-cell">Cashier</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-20 text-center">Sync</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => (
                <TableRow
                  key={sale.id}
                  className="cursor-pointer"
                  onClick={() => setSelectedId(sale.id)}
                >
                  <TableCell className="font-mono font-medium">{sale.or_number}</TableCell>
                  <TableCell className="whitespace-nowrap text-slate-600">
                    {formatDateTime(sale.created_at)}
                  </TableCell>
                  <TableCell className="hidden font-mono text-[10px] text-slate-400 md:table-cell">
                    {sale.txn_id}
                  </TableCell>
                  <TableCell className="hidden text-slate-600 sm:table-cell">
                    {sale.cashier_name}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums text-emerald-700">
                    {formatCurrency(sale.total)}
                  </TableCell>
                  <TableCell className="text-center">
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        sale.synced === 0
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {sale.synced === 0 ? "Pending" : "OK"}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </main>

      {selectedId && (
        <ReceiptView saleId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

export default function HistoryPage() {
  return <HistoryScreen />;
}
