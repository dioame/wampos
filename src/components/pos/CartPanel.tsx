"use client";

import { useEffect, useRef } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/store/cart-store";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CartPanelProps {
  onPay: () => void;
  payButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

const touchBtn =
  "flex min-h-10 min-w-10 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 touch-manipulation hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:bg-slate-100";

export function CartPanel({ onPay, payButtonRef }: CartPanelProps) {
  const lines = useCartStore((s) => s.lines);
  const discountTotal = useCartStore((s) => s.discountTotal);
  const focusLineIndex = useCartStore((s) => s.focusLineIndex);
  const lastAddedProductId = useCartStore((s) => s.lastAddedProductId);
  const lastAddedMessage = useCartStore((s) => s.lastAddedMessage);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const updateWeight = useCartStore((s) => s.updateWeight);
  const adjustWeight = useCartStore((s) => s.adjustWeight);
  const removeLine = useCartStore((s) => s.removeLine);
  const setFocusLineIndex = useCartStore((s) => s.setFocusLineIndex);
  const adjustFocusedQty = useCartStore((s) => s.adjustFocusedQty);
  const tax = useCartStore((s) => s.taxBreakdown)();
  const internalPayRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);

  useEffect(() => {
    if (lastAddedProductId) {
      const idx = lines.findIndex((l) => l.product.id === lastAddedProductId);
      if (idx >= 0) {
        rowRefs.current[idx]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }, [lastAddedProductId, lines]);

  const handleCartKeyDown = (e: React.KeyboardEvent) => {
    if (lines.length === 0) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setFocusLineIndex(Math.min(lines.length - 1, focusLineIndex + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setFocusLineIndex(Math.max(0, focusLineIndex - 1));
        break;
      case "+":
      case "=":
        e.preventDefault();
        adjustFocusedQty(1);
        break;
      case "-":
        e.preventDefault();
        adjustFocusedQty(-1);
        break;
      case "Delete":
      case "Backspace":
        if (e.target instanceof HTMLInputElement) return;
        e.preventDefault();
        removeLine(lines[focusLineIndex].product.id);
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-slate-200 px-2 py-1.5">
        <span className="text-xs font-semibold text-slate-800">
          Cart ({lines.length})
        </span>
        {lastAddedMessage && (
          <p
            className="mt-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white"
            role="status"
            aria-live="polite"
          >
            ✓ {lastAddedMessage}
          </p>
        )}
        <p className="mt-1 text-[10px] text-slate-400">
          F7 / − less · F8 / + more · Del remove · weighed: ±0.1 kg
        </p>
      </div>

      <div
        tabIndex={lines.length > 0 ? 0 : -1}
        aria-label="Cart items"
        onKeyDown={handleCartKeyDown}
        className="min-h-0 flex-1 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
      >
        {lines.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Scan or select a product
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Item</TableHead>
                <TableHead className="w-28 text-center">Qty</TableHead>
                <TableHead className="w-20 text-right">Amt</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((line, index) => {
                const focused = index === focusLineIndex;
                const justAdded = line.product.id === lastAddedProductId;
                return (
                  <TableRow
                    key={line.product.id}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                    className={cn(
                      "touch-manipulation transition-colors",
                      focused && "bg-emerald-50 ring-1 ring-inset ring-emerald-400",
                      justAdded && "animate-cart-added bg-emerald-100",
                    )}
                    onMouseEnter={() => setFocusLineIndex(index)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium leading-tight">
                            {line.product.short_name}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {line.product.sku}
                          </div>
                        </div>
                        {justAdded && (
                          <span className="shrink-0 rounded bg-emerald-600 px-1 py-0.5 text-[9px] font-bold uppercase text-white">
                            New
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {line.product.is_weighed ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Decrease weight for ${line.product.short_name}`}
                            className={touchBtn}
                            onClick={() => adjustWeight(line.product.id, -0.1)}
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={line.weightKg ?? 0.5}
                            onChange={(e) =>
                              updateWeight(
                                line.product.id,
                                parseFloat(e.target.value) || 0.01,
                              )
                            }
                            aria-label={`Weight in kg for ${line.product.short_name}`}
                            className="h-10 w-16 rounded-md border border-slate-300 px-1 text-center text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-emerald-500"
                          />
                          <span className="text-[10px] text-slate-500">kg</span>
                          <button
                            type="button"
                            aria-label={`Increase weight for ${line.product.short_name}`}
                            className={touchBtn}
                            onClick={() => adjustWeight(line.product.id, 0.1)}
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Decrease ${line.product.short_name}`}
                            className={touchBtn}
                            onClick={() =>
                              updateQuantity(line.product.id, line.quantity - 1)
                            }
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-8 text-center text-sm font-semibold tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase ${line.product.short_name}`}
                            className={touchBtn}
                            onClick={() =>
                              updateQuantity(line.product.id, line.quantity + 1)
                            }
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums text-emerald-700">
                      {formatCurrency(line.lineTotal)}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        aria-label={`Remove ${line.product.short_name}`}
                        className={cn(touchBtn, "text-red-600 hover:bg-red-50")}
                        onClick={() => removeLine(line.product.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="border-t border-slate-200 bg-slate-50 px-2 py-2">
        <table className="pos-table w-full text-xs">
          <tbody>
            <tr>
              <td className="py-0.5 text-slate-500">Subtotal</td>
              <td className="py-0.5 text-right tabular-nums">{formatCurrency(tax.subtotal)}</td>
            </tr>
            {discountTotal > 0 && (
              <tr>
                <td className="py-0.5 text-amber-700">Discount</td>
                <td className="py-0.5 text-right tabular-nums text-amber-700">
                  -{formatCurrency(discountTotal)}
                </td>
              </tr>
            )}
            <tr>
              <td className="py-0.5 text-slate-400">VAT 12%</td>
              <td className="py-0.5 text-right tabular-nums text-slate-500">
                {formatCurrency(tax.vatAmount)}
              </td>
            </tr>
            <tr className="border-t border-slate-200">
              <td className="pt-1 font-bold text-slate-900">Total</td>
              <td className="pt-1 text-right text-sm font-bold tabular-nums text-slate-900">
                {formatCurrency(tax.total)}
              </td>
            </tr>
          </tbody>
        </table>
        <Button
          ref={payButtonRef ?? internalPayRef}
          className="mt-2 h-12 w-full text-base font-semibold touch-manipulation"
          disabled={lines.length === 0}
          onClick={onPay}
          aria-keyshortcuts="F4"
        >
          Pay (F4) {lines.length > 0 ? formatCurrency(tax.total) : ""}
        </Button>
      </div>
    </div>
  );
}
