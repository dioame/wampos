"use client";

import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCartStore } from "@/lib/store/cart-store";
import { formatCurrency } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/db/types";
import { cn } from "@/lib/utils";

const METHODS: { id: PaymentMethod; label: string; shortcut: string; offline: boolean }[] = [
  { id: "CASH", label: "Cash", shortcut: "1", offline: true },
  { id: "GCASH", label: "GCash", shortcut: "2", offline: false },
  { id: "MAYA", label: "Maya", shortcut: "3", offline: false },
  { id: "CC", label: "Card", shortcut: "4", offline: false },
];

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  online: boolean;
  onComplete: (data: {
    method: PaymentMethod;
    tendered?: number;
    reference?: string;
  }) => void;
}

export function PaymentModal({
  open,
  onOpenChange,
  online,
  onComplete,
}: PaymentModalProps) {
  const tax = useCartStore((s) => s.taxBreakdown)();
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [tendered, setTendered] = useState("");
  const [reference, setReference] = useState("");
  const tenderedRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const total = tax.total;
  const tenderedNum = parseFloat(tendered) || 0;
  const change = method === "CASH" ? Math.max(0, tenderedNum - total) : 0;
  const canPay = method === "CASH" ? tenderedNum >= total : online;

  useEffect(() => {
    if (!open) return;
    setMethod("CASH");
    setTendered("");
    setReference("");
    const t = setTimeout(() => tenderedRef.current?.focus(), 150);
    return () => clearTimeout(t);
  }, [open]);

  const handlePay = () => {
    if (!canPay) return;
    onComplete({
      method,
      tendered: method === "CASH" ? tenderedNum : total,
      reference: reference || undefined,
    });
    setTendered("");
    setReference("");
    setMethod("CASH");
  };

  const isFieldTarget = (target: EventTarget | null) => {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Let inputs receive digits and text — shortcuts only when not typing in a field
    if (isFieldTarget(e.target)) return;

    const idx = METHODS.findIndex((m) => m.shortcut === e.key);
    if (idx >= 0) {
      const m = METHODS[idx];
      if (online || m.offline) {
        e.preventDefault();
        setMethod(m.id);
        if (m.id === "CASH") setTimeout(() => tenderedRef.current?.focus(), 50);
      }
      return;
    }
    if (e.key === "e" || e.key === "E") {
      if (method === "CASH") {
        e.preventDefault();
        setTendered(total.toFixed(2));
        tenderedRef.current?.focus();
      }
      return;
    }
    if (e.key === "Enter" && canPay) {
      e.preventDefault();
      handlePay();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        onKeyDown={handleKeyDown}
        aria-describedby="payment-shortcuts"
      >
        <DialogHeader>
          <DialogTitle>Payment</DialogTitle>
        </DialogHeader>

        <p className="text-center text-3xl font-bold text-emerald-700" aria-live="polite">
          {formatCurrency(total)}
        </p>

        {!online && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
            Offline — cash only (press 1)
          </p>
        )}

        <p id="payment-shortcuts" className="text-center text-[10px] text-slate-500">
          1 Cash · 2 GCash · 3 Maya · 4 Card · E exact · Enter confirm · Esc close
        </p>

        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Payment method">
          {METHODS.map((m) => (
            <Button
              key={m.id}
              type="button"
              variant={method === m.id ? "default" : "outline"}
              disabled={!online && !m.offline}
              onClick={() => setMethod(m.id)}
              className={cn(
                "h-12 touch-manipulation text-sm",
                method === m.id && "ring-2 ring-emerald-400",
              )}
              aria-keyshortcuts={m.shortcut}
            >
              <span className="mr-1.5 rounded bg-black/10 px-1 font-mono text-xs">
                {m.shortcut}
              </span>
              {m.label}
            </Button>
          ))}
        </div>

        {method === "CASH" && (
          <div className="space-y-2">
            <label htmlFor="tendered" className="text-sm font-medium text-slate-700">
              Amount tendered
            </label>
            <Input
              id="tendered"
              ref={tenderedRef}
              type="number"
              inputMode="decimal"
              step="0.01"
              placeholder={total.toFixed(2)}
              value={tendered}
              onChange={(e) => setTendered(e.target.value)}
              className="h-12 text-lg"
              onKeyDown={(e) => {
                if (e.key === "Enter" && canPay) {
                  e.preventDefault();
                  handlePay();
                }
              }}
            />
            <div className="flex flex-wrap gap-2">
              {[total, 100, 200, 500, 1000].map((amt) => (
                <Button
                  key={amt}
                  type="button"
                  variant="secondary"
                  className="h-10 min-w-[4rem] touch-manipulation"
                  onClick={() => setTendered(String(amt))}
                >
                  {amt === total ? "Exact (E)" : `₱${amt}`}
                </Button>
              ))}
            </div>
            {tenderedNum >= total && (
              <p className="text-center text-xl font-semibold text-emerald-700" aria-live="polite">
                Change: {formatCurrency(change)}
              </p>
            )}
          </div>
        )}

        {method !== "CASH" && online && (
          <div className="space-y-2">
            <label htmlFor="pay-ref" className="text-sm font-medium text-slate-700">
              Reference #
            </label>
            <Input
              id="pay-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="h-11"
              onKeyDown={(e) => e.key === "Enter" && canPay && handlePay()}
            />
          </div>
        )}

        <Button
          ref={confirmRef}
          type="button"
          className="h-12 w-full touch-manipulation text-base"
          disabled={!canPay}
          onClick={handlePay}
        >
          Confirm (Enter)
        </Button>
      </DialogContent>
    </Dialog>
  );
}
