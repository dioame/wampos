"use client";

import { useEffect } from "react";

interface UsePosKeyboardOptions {
  enabled?: boolean;
  payDisabled?: boolean;
  modalOpen?: boolean;
  cartHasItems?: boolean;
  onFocusScan: () => void;
  onPay: () => void;
  onCartQtyUp?: () => void;
  onCartQtyDown?: () => void;
  onClearCart?: () => void;
  onEscape?: () => void;
}

function isTypingTarget(el: EventTarget | null) {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

export function usePosKeyboard({
  enabled = true,
  payDisabled = false,
  modalOpen = false,
  cartHasItems = false,
  onFocusScan,
  onPay,
  onCartQtyUp,
  onCartQtyDown,
  onClearCart,
  onEscape,
}: UsePosKeyboardOptions) {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inDialog = target?.closest("[role='dialog']");

      if (e.key === "Escape") {
        onEscape?.();
        return;
      }

      if (modalOpen || inDialog) return;

      const typing = isTypingTarget(e.target);

      if (e.key === "F2" || (e.key === "/" && !typing)) {
        e.preventDefault();
        onFocusScan();
        return;
      }

      if (e.key === "F4" && !payDisabled) {
        e.preventDefault();
        onPay();
        return;
      }

      if (cartHasItems && !typing && (e.key === "+" || e.key === "=")) {
        e.preventDefault();
        onCartQtyUp?.();
        return;
      }

      if (cartHasItems && !typing && e.key === "-") {
        e.preventDefault();
        onCartQtyDown?.();
        return;
      }

      if (e.key === "F8" && cartHasItems) {
        e.preventDefault();
        onCartQtyUp?.();
        return;
      }

      if (e.key === "F7" && cartHasItems) {
        e.preventDefault();
        onCartQtyDown?.();
        return;
      }

      if (e.key === "F9" && onClearCart && e.ctrlKey) {
        e.preventDefault();
        if (window.confirm("Clear all items from cart?")) onClearCart();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    enabled,
    modalOpen,
    payDisabled,
    cartHasItems,
    onFocusScan,
    onPay,
    onCartQtyUp,
    onCartQtyDown,
    onClearCart,
    onEscape,
  ]);
}
