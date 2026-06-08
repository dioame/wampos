"use client";

import { create } from "zustand";
import type { CartLine, Product } from "@/lib/db/types";
import { calculateTaxBreakdown } from "@/lib/pos/tax";

const WEIGHT_STEP_KG = 0.1;
const DEFAULT_WEIGHT_KG = 0.5;

function roundWeight(kg: number) {
  return Math.round(kg * 100) / 100;
}

function lineTotal(product: Product, quantity: number, weightKg?: number): number {
  if (product.is_weighed && weightKg != null) {
    const perKg = product.price_per_kg ?? product.selling_price;
    return Math.round(perKg * weightKg * 100) / 100;
  }
  return Math.round(product.selling_price * quantity * 100) / 100;
}

function addedMessage(product: Product, line: CartLine): string {
  if (product.is_weighed && line.weightKg != null) {
    return `Added ${product.short_name} (${roundWeight(line.weightKg)} kg)`;
  }
  if (!product.is_weighed && line.quantity > 1) {
    return `Added ${product.short_name} ×${line.quantity}`;
  }
  return `Added ${product.short_name}`;
}

interface CartState {
  lines: CartLine[];
  discountTotal: number;
  vatRate: number;
  focusLineIndex: number;
  lastAddedProductId: string | null;
  lastAddedMessage: string | null;
  addProduct: (product: Product, quantity?: number, weightKg?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateWeight: (productId: string, weightKg: number) => void;
  adjustWeight: (productId: string, deltaKg: number) => void;
  removeLine: (productId: string) => void;
  setFocusLineIndex: (index: number) => void;
  adjustFocusedQty: (delta: number) => void;
  setDiscount: (amount: number) => void;
  setVatRate: (rate: number) => void;
  clear: () => void;
  itemCount: () => number;
  subtotal: () => number;
  taxBreakdown: () => ReturnType<typeof calculateTaxBreakdown>;
}

export const useCartStore = create<CartState>((set, get) => ({
  lines: [],
  discountTotal: 0,
  vatRate: 0.12,
  focusLineIndex: 0,
  lastAddedProductId: null,
  lastAddedMessage: null,

  addProduct: (product, quantity = 1, weightKg) => {
    if (product.stock_on_hand <= 0 && !product.is_weighed) return;

    let nextLines: CartLine[] = get().lines;
    const existing = nextLines.find((l) => l.product.id === product.id);

    if (existing) {
      if (product.is_weighed) {
        const addKg = roundWeight(weightKg ?? DEFAULT_WEIGHT_KG);
        const newWeight = roundWeight((existing.weightKg ?? 0) + addKg);
        nextLines = nextLines.map((l) =>
          l.product.id === product.id
            ? {
                ...l,
                quantity: 1,
                weightKg: newWeight,
                lineTotal: lineTotal(product, 1, newWeight),
              }
            : l,
        );
      } else {
        const newQty = existing.quantity + quantity;
        nextLines = nextLines.map((l) =>
          l.product.id === product.id
            ? {
                ...l,
                quantity: newQty,
                lineTotal: lineTotal(product, newQty),
              }
            : l,
        );
      }
    } else {
      const qty = product.is_weighed ? 1 : quantity;
      const w = product.is_weighed
        ? roundWeight(weightKg ?? DEFAULT_WEIGHT_KG)
        : undefined;
      nextLines = [
        ...nextLines,
        {
          product,
          quantity: qty,
          weightKg: w,
          lineTotal: lineTotal(product, qty, w),
          discount: 0,
        },
      ];
    }

    const focusLineIndex = nextLines.findIndex((l) => l.product.id === product.id);
    const line = nextLines[focusLineIndex]!;

    set({
      lines: nextLines,
      focusLineIndex: Math.max(0, focusLineIndex),
      lastAddedProductId: product.id,
      lastAddedMessage: addedMessage(product, line),
    });
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeLine(productId);
      return;
    }
    set((state) => ({
      lines: state.lines.map((l) =>
        l.product.id === productId
          ? {
              ...l,
              quantity,
              lineTotal: lineTotal(l.product, quantity, l.weightKg),
            }
          : l,
      ),
    }));
  },

  updateWeight: (productId, weightKg) => {
    const w = roundWeight(weightKg);
    if (w <= 0) {
      get().removeLine(productId);
      return;
    }
    set((state) => ({
      lines: state.lines.map((l) =>
        l.product.id === productId
          ? {
              ...l,
              weightKg: w,
              lineTotal: lineTotal(l.product, 1, w),
            }
          : l,
      ),
    }));
  },

  adjustWeight: (productId, deltaKg) => {
    const line = get().lines.find((l) => l.product.id === productId);
    if (!line?.product.is_weighed) return;
    const next = roundWeight((line.weightKg ?? DEFAULT_WEIGHT_KG) + deltaKg);
    get().updateWeight(productId, next);
  },

  removeLine: (productId) => {
    set((state) => {
      const lines = state.lines.filter((l) => l.product.id !== productId);
      return {
        lines,
        focusLineIndex: Math.min(state.focusLineIndex, Math.max(0, lines.length - 1)),
        lastAddedProductId:
          state.lastAddedProductId === productId ? null : state.lastAddedProductId,
      };
    });
  },

  setFocusLineIndex: (index) => set({ focusLineIndex: index }),

  adjustFocusedQty: (delta) => {
    const { lines, focusLineIndex } = get();
    const line = lines[focusLineIndex];
    if (!line) return;
    if (line.product.is_weighed) {
      get().adjustWeight(line.product.id, delta * WEIGHT_STEP_KG);
      return;
    }
    get().updateQuantity(line.product.id, line.quantity + delta);
  },

  setDiscount: (discountTotal) => set({ discountTotal }),

  setVatRate: (rate) => set({ vatRate: rate > 0 ? rate : 0.12 }),

  clear: () =>
    set({
      lines: [],
      discountTotal: 0,
      focusLineIndex: 0,
      lastAddedProductId: null,
      lastAddedMessage: null,
    }),

  itemCount: () =>
    get().lines.reduce((sum, l) => sum + (l.weightKg ? 1 : l.quantity), 0),

  subtotal: () => get().lines.reduce((sum, l) => sum + l.lineTotal, 0),

  taxBreakdown: () => {
    const { lines, discountTotal, vatRate } = get();
    return calculateTaxBreakdown(
      lines.map((l) => ({
        lineTotal: l.lineTotal,
        vatClass: l.product.vat_class,
      })),
      discountTotal,
      vatRate,
    );
  },
}));
