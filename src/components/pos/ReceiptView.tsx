"use client";

import { useEffect, useState } from "react";
import { Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDb } from "@/components/providers/db-provider";
import { getSaleWithDetails } from "@/lib/db/repositories/sales";
import { getStoreInfo } from "@/lib/db/repositories/settings";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import type { Sale, SaleItem, Payment } from "@/lib/db/types";

interface ReceiptViewProps {
  saleId: string;
  onClose: () => void;
}

export function ReceiptView({ saleId, onClose }: ReceiptViewProps) {
  const db = useDb();
  const [data, setData] = useState<{
    sale: Sale;
    items: SaleItem[];
    payments: Payment[];
  } | null>(null);
  const store = getStoreInfo(db);

  useEffect(() => {
    const result = getSaleWithDetails(db, saleId);
    setData(result);
  }, [db, saleId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!data) return null;

  const { sale, items, payments } = data;
  const payment = payments[0];

  const handlePrint = () => window.print();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white shadow-xl print:shadow-none">
        <div className="flex items-center justify-between border-b p-4 print:hidden">
          <h2 className="font-semibold">Receipt</h2>
          <div className="flex gap-2">
            <Button variant="outline" className="h-10 touch-manipulation" onClick={handlePrint}>
              <Printer className="mr-1 h-4 w-4" aria-hidden />
              Print
            </Button>
            <Button
              variant="ghost"
              className="h-10 w-10 touch-manipulation"
              aria-label="Close receipt (Escape)"
              onClick={onClose}
            >
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>

        <div className="receipt p-6 font-mono text-xs leading-relaxed text-slate-900">
          <p className="text-center font-bold text-sm">{store.name}</p>
          {store.address && <p className="text-center">{store.address}</p>}
          {store.phone && <p className="text-center">Tel: {store.phone}</p>}
          {store.tin && <p className="text-center">VAT Reg. TIN: {store.tin}</p>}
          <p className="my-2 text-center">━━━━━━━━━━━━━━━━━━━━</p>

          <p>OR #: {sale.or_number}</p>
          <p>Txn: {sale.txn_id}</p>
          <p>Date: {formatDateTime(sale.created_at)}</p>
          <p>Cashier: {sale.cashier_name} ({sale.cashier_id})</p>
          <p>Terminal: {store.terminalId}</p>
          <p className="my-2">━━━━━━━━━━━━━━━━━━━━</p>
          <p className="font-semibold">ITEMS:</p>

          {items.map((item) => (
            <div key={item.id} className="mt-1">
              <p>
                {item.product_name}
                {item.weight_kg ? ` ${item.weight_kg}kg` : ` x${item.quantity}`}
              </p>
              <p className="flex justify-between pl-2">
                <span>[{item.sku}]</span>
                <span>{formatCurrency(item.line_total)}</span>
              </p>
            </div>
          ))}

          <p className="my-2">━━━━━━━━━━━━━━━━━━━━</p>
          <p className="flex justify-between">
            <span>Subtotal:</span>
            <span>{formatCurrency(sale.subtotal)}</span>
          </p>
          {sale.discount_total > 0 && (
            <p className="flex justify-between">
              <span>Discount:</span>
              <span>-{formatCurrency(sale.discount_total)}</span>
            </p>
          )}
          <p className="flex justify-between font-bold text-sm">
            <span>TOTAL:</span>
            <span>{formatCurrency(sale.total)}</span>
          </p>
          <p className="flex justify-between text-[10px]">
            <span>VATable Sales:</span>
            <span>{formatCurrency(sale.vatable_sales)}</span>
          </p>
          <p className="flex justify-between text-[10px]">
            <span>VAT ({store.vatRatePercent}%):</span>
            <span>{formatCurrency(sale.vat_amount)}</span>
          </p>
          <p className="flex justify-between text-[10px]">
            <span>VAT-Exempt:</span>
            <span>{formatCurrency(sale.vat_exempt_sales)}</span>
          </p>

          {payment && (
            <>
              <p className="my-2">━━━━━━━━━━━━━━━━━━━━</p>
              <p>Payment: {payment.method}</p>
              {payment.method === "CASH" && payment.tendered != null && (
                <>
                  <p className="flex justify-between">
                    <span>Tendered:</span>
                    <span>{formatCurrency(payment.tendered)}</span>
                  </p>
                  <p className="flex justify-between font-bold">
                    <span>CHANGE:</span>
                    <span>{formatCurrency(payment.change_amount)}</span>
                  </p>
                </>
              )}
              {payment.reference && <p>Ref: {payment.reference}</p>}
            </>
          )}

          <p className="my-3 text-center text-[10px]">
            This serves as your OFFICIAL RECEIPT (OR)
          </p>
          <p className="text-center text-[10px]">[{sale.txn_id}]</p>
          {store.receiptFooter && (
            <p className="mt-2 text-center">{store.receiptFooter}</p>
          )}
          {sale.synced === 0 && (
            <p className="mt-2 text-center text-amber-600">* Pending cloud sync *</p>
          )}
        </div>

        <div className="border-t p-4 print:hidden">
          <Button className="h-12 w-full touch-manipulation text-base" autoFocus onClick={onClose}>
            New Sale (Esc)
          </Button>
        </div>
      </div>
    </div>
  );
}
