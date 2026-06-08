"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Input } from "@/components/ui/input";
import { ScanLine } from "lucide-react";

export interface BarcodeScannerHandle {
  focus: () => void;
}

interface BarcodeScannerProps {
  onScan: (code: string) => void;
  onSearchChange?: (query: string) => void;
  /** Arrow keys / Enter while results are shown — navigate list from search field */
  onSearchListKey?: (e: React.KeyboardEvent<HTMLInputElement>) => boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

/** HID keyboard-wedge scanner: accumulates chars until Enter. */
export const BarcodeScanner = forwardRef<BarcodeScannerHandle, BarcodeScannerProps>(
  function BarcodeScanner(
    { onScan, onSearchChange, onSearchListKey, disabled, autoFocus = true },
    ref,
  ) {
    const bufferRef = useRef("");
    const inputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
    }));

    useEffect(() => {
      if (autoFocus && !disabled) {
        const t = setTimeout(() => inputRef.current?.focus(), 100);
        return () => clearTimeout(t);
      }
    }, [autoFocus, disabled]);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (disabled) return;
        const target = e.target as HTMLElement;
        if (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.closest("[role='dialog']")
        ) {
          return;
        }

        if (e.key === "Enter" && bufferRef.current.length > 0) {
          e.preventDefault();
          onScan(bufferRef.current.trim());
          bufferRef.current = "";
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          bufferRef.current += e.key;
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onScan, disabled]);

    return (
      <div className="relative">
        <ScanLine className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          ref={inputRef}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          aria-label="Barcode scanner and product search. Press F2 to focus."
          placeholder="Scan or type to search products (F2)…"
          className="h-10 pl-9 text-sm focus-visible:ring-2 focus-visible:ring-emerald-500"
          disabled={disabled}
          onChange={(e) => onSearchChange?.(e.target.value)}
          onKeyDown={(e) => {
            if (onSearchListKey?.(e)) return;

            if (e.key === "Enter") {
              const val = (e.target as HTMLInputElement).value.trim();
              if (val) {
                onScan(val);
                (e.target as HTMLInputElement).value = "";
                onSearchChange?.("");
              }
            }
          }}
        />
      </div>
    );
  },
);
