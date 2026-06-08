"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BarChart3, Download, Printer } from "lucide-react";
import { StaffNav } from "@/components/layout/StaffNav";
import { AccessDenied } from "@/components/auth/AccessDenied";
import { SyncStatus } from "@/components/pos/SyncStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store/auth-store";
import { usePermission } from "@/hooks/use-permission";
import { useDb } from "@/components/providers/db-provider";
import { getStoreConfig } from "@/lib/db/repositories/settings";
import {
  getCashierBreakdown,
  getDailySales,
  getLowStockProducts,
  getPaymentBreakdown,
  getSalesSummary,
  getTopProducts,
  type CashierBreakdown,
  type DailySales,
  type LowStockRow,
  type PaymentBreakdown,
  type SalesSummary,
  type TopProductRow,
} from "@/lib/db/repositories/reports";
import {
  formatInputDate,
  rangeFromPreset,
  type DatePreset,
} from "@/lib/reports/date-range";
import { formatCurrency } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PRESETS: { id: DatePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "7 days" },
  { id: "month", label: "Month" },
  { id: "custom", label: "Custom" },
];

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Cash",
  GCASH: "GCash",
  MAYA: "Maya",
  CC: "Card",
  DC: "Debit",
  SPLIT: "Split",
};

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

function ReportsScreen() {
  const db = useDb();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const canReports = usePermission("reports");
  const store = getStoreConfig(db);

  const [preset, setPreset] = useState<DatePreset>("today");
  const [customFrom, setCustomFrom] = useState(formatInputDate(new Date()));
  const [customTo, setCustomTo] = useState(formatInputDate(new Date()));

  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [payments, setPayments] = useState<PaymentBreakdown[]>([]);
  const [cashiers, setCashiers] = useState<CashierBreakdown[]>([]);
  const [daily, setDaily] = useState<DailySales[]>([]);
  const [topProducts, setTopProducts] = useState<TopProductRow[]>([]);
  const [lowStock, setLowStock] = useState<LowStockRow[]>([]);

  const range = useMemo(
    () => rangeFromPreset(preset, customFrom, customTo),
    [preset, customFrom, customTo],
  );

  const load = useCallback(() => {
    const r = { from: range.from, to: range.to };
    setSummary(getSalesSummary(db, r));
    setPayments(getPaymentBreakdown(db, r));
    setCashiers(getCashierBreakdown(db, r));
    setDaily(getDailySales(db, r));
    setTopProducts(getTopProducts(db, r));
    setLowStock(getLowStockProducts(db));
  }, [db, range.from, range.to]);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  useEffect(() => {
    if (user && canReports) load();
  }, [user, canReports, load]);

  useEffect(() => {
    const onSale = () => load();
    window.addEventListener("wampos:sale-completed", onSale);
    return () => window.removeEventListener("wampos:sale-completed", onSale);
  }, [load]);

  const exportCsv = () => {
    if (!summary) return;
    const lines: string[] = [
      `WamPOS Sales Report — ${range.label}`,
      `Store,${store.storeName}`,
      `Period,${range.label}`,
      "",
      "Summary",
      `Transactions,${summary.transactionCount}`,
      `Gross sales,${summary.grossSales.toFixed(2)}`,
      `Average ticket,${summary.avgTicket.toFixed(2)}`,
      `VAT,${summary.vatAmount.toFixed(2)}`,
      `Discounts,${summary.discountTotal.toFixed(2)}`,
      "",
      "Payment method,Count,Total",
      ...payments.map((p) => `${p.method},${p.count},${p.total.toFixed(2)}`),
      "",
      "Cashier,Transactions,Total",
      ...cashiers.map((c) => `${c.cashier_name},${c.count},${c.total.toFixed(2)}`),
      "",
      "Date,Transactions,Total",
      ...daily.map((d) => `${d.date},${d.count},${d.total.toFixed(2)}`),
      "",
      "SKU,Product,Qty sold,Revenue",
      ...topProducts.map((p) => `${p.sku},"${p.product_name}",${p.qty},${p.revenue.toFixed(2)}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wampos-report-${preset}-${formatInputDate(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return null;

  if (!canReports) {
    return (
      <div className="flex h-screen flex-col bg-slate-100 text-sm">
        <header className="flex h-9 shrink-0 items-center border-b border-slate-300 bg-white px-2">
          <StaffNav />
        </header>
        <AccessDenied message="Reports are available to supervisors and administrators." />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-sm print:h-auto print:min-h-0">
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-2 print:hidden">
        <div className="flex items-center gap-2">
          <Link href="/pos">
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Back">
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <BarChart3 className="h-4 w-4 text-emerald-600" aria-hidden />
          <h1 className="text-xs font-semibold">Reports</h1>
        </div>
        <div className="flex items-center gap-2">
          <StaffNav />
          <SyncStatus className="scale-90" />
        </div>
      </header>

      <main className="report-print min-h-0 flex-1 overflow-auto p-3 print:block print:h-auto print:overflow-visible print:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 print:hidden">
          <div className="flex flex-wrap gap-1">
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={preset === p.id ? "default" : "outline"}
                className="h-8 text-xs"
                onClick={() => setPreset(p.id)}
              >
                {p.label}
              </Button>
            ))}
          </div>
          {preset === "custom" && (
            <>
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 w-36 text-xs"
              />
              <span className="text-xs text-slate-500">to</span>
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 w-36 text-xs"
              />
            </>
          )}
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={load}>
            Refresh
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => window.print()}>
            <Printer className="mr-1 h-3 w-3" />
            Print
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={exportCsv}>
            <Download className="mr-1 h-3 w-3" />
            CSV
          </Button>
        </div>

        <div className="mb-4 hidden print:block">
          <h2 className="text-base font-semibold">{store.storeName}</h2>
          <p className="text-xs text-slate-600">Sales report — {range.label}</p>
          <p className="text-[10px] text-slate-500">
            Generated {new Date().toLocaleString("en-PH")}
          </p>
        </div>

        {summary && (
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <SummaryCard label="Gross sales" value={formatCurrency(summary.grossSales)} />
            <SummaryCard label="Transactions" value={String(summary.transactionCount)} />
            <SummaryCard label="Avg ticket" value={formatCurrency(summary.avgTicket)} />
            <SummaryCard label="VAT (12%)" value={formatCurrency(summary.vatAmount)} />
            <SummaryCard label="Discounts" value={formatCurrency(summary.discountTotal)} />
            <SummaryCard label="Vatable sales" value={formatCurrency(summary.vatableSales)} />
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <ReportTable
            title="By payment method"
            empty="No payments in this period"
            headers={["Method", "Count", "Total"]}
            rows={payments.map((p) => [
              PAYMENT_LABELS[p.method] ?? p.method,
              String(p.count),
              formatCurrency(p.total),
            ])}
          />

          <ReportTable
            title="By cashier"
            empty="No sales in this period"
            headers={["Cashier", "Txns", "Total"]}
            rows={cashiers.map((c) => [
              c.cashier_name,
              String(c.count),
              formatCurrency(c.total),
            ])}
          />

          {daily.length > 1 && (
            <ReportTable
              title="Daily sales"
              empty="No daily breakdown"
              headers={["Date", "Txns", "Total"]}
              rows={daily.map((d) => [d.date, String(d.count), formatCurrency(d.total)])}
            />
          )}

          <ReportTable
            title="Top products"
            empty="No items sold in this period"
            headers={["Product", "Qty", "Revenue"]}
            rows={topProducts.map((p) => [
              p.product_name,
              String(Math.round(p.qty * 100) / 100),
              formatCurrency(p.revenue),
            ])}
          />

          <ReportTable
            title="Low stock"
            empty="All products above minimum stock"
            headers={["Product", "Stock", "Min", "Price"]}
            rows={lowStock.map((p) => [
              p.short_name,
              String(p.stock_on_hand),
              String(p.min_stock),
              formatCurrency(p.selling_price),
            ])}
          />
        </div>
      </main>
    </div>
  );
}

function ReportTable({
  title,
  headers,
  rows,
  empty,
}: {
  title: string;
  headers: string[];
  rows: string[][];
  empty: string;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <h3 className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="px-3 py-4 text-center text-xs text-slate-500">{empty}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {headers.map((h) => (
                <TableHead key={h} className="text-[10px]">
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i}>
                {row.map((cell, j) => (
                  <TableCell
                    key={j}
                    className={`text-[11px] ${j === row.length - 1 ? "text-right font-medium tabular-nums" : ""}`}
                  >
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

export default function ReportsPage() {
  return <ReportsScreen />;
}
