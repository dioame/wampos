"use client";

import { useEffect, useRef } from "react";
import { useDb } from "@/components/providers/db-provider";
import { useAuthStore } from "@/lib/store/auth-store";
import { useCartStore } from "@/lib/store/cart-store";
import {
  clearCartDraft,
  loadCartDraft,
  saveCartDraft,
} from "@/lib/db/repositories/cart";

/** Persists open cart to SQLite (settings) per cashier — survives refresh & offline. */
export function useCartPersistence() {
  const db = useDb();
  const user = useAuthStore((s) => s.user);
  const lines = useCartStore((s) => s.lines);
  const discountTotal = useCartStore((s) => s.discountTotal);
  const hydrated = useRef(false);

  useEffect(() => {
    if (!user) return;
    hydrated.current = false;
    const draft = loadCartDraft(db, user.id);
    if (draft?.lines?.length) {
      useCartStore.setState({
        lines: draft.lines,
        discountTotal: draft.discountTotal ?? 0,
      });
    }
    hydrated.current = true;
  }, [db, user?.id]);

  useEffect(() => {
    if (!user || !hydrated.current) return;
    const timer = setTimeout(() => {
      if (lines.length === 0 && discountTotal === 0) {
        clearCartDraft(db, user.id);
      } else {
        saveCartDraft(db, user.id, { lines, discountTotal });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [db, user, lines, discountTotal]);
}
