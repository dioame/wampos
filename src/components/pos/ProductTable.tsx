"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { Product } from "@/lib/db/types";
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

export interface ProductTableHandle {
  handleKey: (e: { key: string; preventDefault: () => void }) => boolean;
  addFocused: () => void;
  focus: () => void;
}

interface ProductTableProps {
  products: Product[];
  searchQuery?: string;
  onSelect: (product: Product) => void;
}

export const ProductTable = forwardRef<ProductTableHandle, ProductTableProps>(
  function ProductTable({ products, searchQuery = "", onSelect }, ref) {
    const [focusIndex, setFocusIndex] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);

    useEffect(() => {
      setFocusIndex(0);
    }, [products]);

    const scrollToRow = useCallback((index: number) => {
      rowRefs.current[index]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, []);

    const addFocused = useCallback(() => {
      const p = products[focusIndex];
      if (!p) return;
      const outOfStock = p.stock_on_hand <= 0 && !p.is_weighed;
      if (!outOfStock) onSelect(p);
    }, [products, focusIndex, onSelect]);

    const moveFocus = useCallback(
      (delta: number) => {
        if (products.length === 0) return;
        setFocusIndex((i) => {
          const next = Math.max(0, Math.min(products.length - 1, i + delta));
          scrollToRow(next);
          return next;
        });
      },
      [products.length, scrollToRow],
    );

    const handleKey = useCallback(
      (e: { key: string; preventDefault: () => void }) => {
        if (products.length === 0) return false;

        switch (e.key) {
          case "ArrowDown":
            e.preventDefault();
            moveFocus(1);
            return true;
          case "ArrowUp":
            e.preventDefault();
            moveFocus(-1);
            return true;
          case "PageDown":
            e.preventDefault();
            moveFocus(8);
            return true;
          case "PageUp":
            e.preventDefault();
            moveFocus(-8);
            return true;
          case "Home":
            e.preventDefault();
            setFocusIndex(0);
            scrollToRow(0);
            return true;
          case "End":
            e.preventDefault();
            setFocusIndex(products.length - 1);
            scrollToRow(products.length - 1);
            return true;
          case "Enter":
          case " ":
            e.preventDefault();
            addFocused();
            return true;
          default:
            return false;
        }
      },
      [products.length, moveFocus, scrollToRow, addFocused],
    );

    useImperativeHandle(
      ref,
      () => ({
        handleKey,
        addFocused,
        focus: () => containerRef.current?.focus(),
      }),
      [handleKey, addFocused],
    );

    const handleContainerKeyDown = (e: React.KeyboardEvent) => {
      handleKey(e);
    };

    if (!searchQuery.trim()) {
      return (
        <p className="py-12 text-center text-sm text-slate-400">
          Scan a barcode or type to search
          <span className="mt-1 block text-xs text-slate-400">Up to 20 results</span>
        </p>
      );
    }

    if (products.length === 0) {
      return (
        <p className="py-12 text-center text-sm text-slate-500">
          No products match &ldquo;{searchQuery.trim()}&rdquo;
        </p>
      );
    }

    return (
      <div
        ref={containerRef}
        tabIndex={0}
        role="grid"
        aria-label="Search results. Arrow keys select, Enter adds to cart."
        aria-activedescendant={`product-row-${focusIndex}`}
        onKeyDown={handleContainerKeyDown}
        className="outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500"
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[32%]">Product</TableHead>
              <TableHead className="w-[14%]">SKU</TableHead>
              <TableHead className="hidden w-[18%] sm:table-cell">Category</TableHead>
              <TableHead className="w-[14%] text-right">Price</TableHead>
              <TableHead className="w-[10%] text-right">SOH</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product, index) => {
              const outOfStock = product.stock_on_hand <= 0 && !product.is_weighed;
              const focused = index === focusIndex;
              return (
                <TableRow
                  key={product.id}
                  id={`product-row-${index}`}
                  ref={(el) => {
                    rowRefs.current[index] = el;
                  }}
                  role="row"
                  aria-selected={focused}
                  onClick={() => !outOfStock && onSelect(product)}
                  onMouseEnter={() => setFocusIndex(index)}
                  className={cn(
                    "cursor-pointer touch-manipulation",
                    outOfStock && "cursor-not-allowed opacity-45",
                    focused && "bg-emerald-100 ring-2 ring-inset ring-emerald-500",
                  )}
                >
                  <TableCell className="font-medium">{product.short_name}</TableCell>
                  <TableCell className="font-mono text-slate-500">{product.sku}</TableCell>
                  <TableCell className="hidden truncate text-slate-500 sm:table-cell">
                    {product.category}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-emerald-700">
                    {product.is_weighed
                      ? `${formatCurrency(product.price_per_kg ?? product.selling_price)}/kg`
                      : formatCurrency(product.selling_price)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-slate-500">
                    {product.stock_on_hand}
                    {product.is_weighed ? "kg" : ""}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <p className="border-t border-slate-100 px-2 py-1 text-[10px] text-slate-400">
          {focusIndex + 1}/{products.length} · ↑↓ from search or here · Enter add
        </p>
      </div>
    );
  },
);
