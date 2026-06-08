"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShoppingCart } from "lucide-react";
import { StaffNav } from "@/components/layout/StaffNav";
import { useDb } from "@/components/providers/db-provider";
import { ProductTable, type ProductTableHandle } from "@/components/pos/ProductTable";
import { CartPanel } from "@/components/pos/CartPanel";
import { PaymentModal } from "@/components/pos/PaymentModal";
import { ReceiptView } from "@/components/pos/ReceiptView";
import { SyncStatus } from "@/components/pos/SyncStatus";
import { BarcodeScanner, type BarcodeScannerHandle } from "@/components/pos/BarcodeScanner";
import { KeyboardHints } from "@/components/pos/KeyboardHints";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store/auth-store";
import { useCartStore } from "@/lib/store/cart-store";
import { usePosKeyboard } from "@/hooks/use-pos-keyboard";
import {
  findProductByBarcode,
  searchProducts,
  PRODUCT_SEARCH_LIMIT,
} from "@/lib/db/repositories/products";
import { completeSale } from "@/lib/db/repositories/sales";
import { clearCartDraft } from "@/lib/db/repositories/cart";
import { getVatRate } from "@/lib/db/repositories/settings";
import { useCartPersistence } from "@/hooks/use-cart-persistence";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
function PosScreen() {
  const db = useDb();
  useCartPersistence();

  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const addProduct = useCartStore((s) => s.addProduct);
  const clearCart = useCartStore((s) => s.clear);
  const setVatRate = useCartStore((s) => s.setVatRate);

  useEffect(() => {
    setVatRate(getVatRate(db));
    const onSettings = () => setVatRate(getVatRate(db));
    window.addEventListener("wampos:settings-updated", onSettings);
    return () => window.removeEventListener("wampos:settings-updated", onSettings);
  }, [db, setVatRate]);
  const adjustFocusedQty = useCartStore((s) => s.adjustFocusedQty);
  const cartLines = useCartStore((s) => s.lines);

  const scanRef = useRef<BarcodeScannerHandle>(null);
  const productTableRef = useRef<ProductTableHandle>(null);
  const productListRef = useRef<HTMLDivElement>(null);
  const payButtonRef = useRef<HTMLButtonElement>(null);

  const [search, setSearch] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [receiptSaleId, setReceiptSaleId] = useState<string | null>(null);
  const [scanAlert, setScanAlert] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  const modalOpen = payOpen || cartOpen || !!receiptSaleId;

  const openPay = useCallback(() => {
    if (cartLines.length === 0) return;
    setCartOpen(false);
    setPayOpen(true);
  }, [cartLines.length]);

  const addToCart = useCallback(
    (product: Parameters<typeof addProduct>[0]) => {
      if (product.stock_on_hand <= 0 && !product.is_weighed) {
        setScanAlert(`${product.short_name} — out of stock`);
        return;
      }
      addProduct(product);
      scanRef.current?.focus();
    },
    [addProduct],
  );

  usePosKeyboard({
    enabled: !!user,
    payDisabled: cartLines.length === 0,
    modalOpen,
    cartHasItems: cartLines.length > 0,
    onFocusScan: () => scanRef.current?.focus(),
    onPay: openPay,
    onCartQtyUp: () => adjustFocusedQty(1),
    onCartQtyDown: () => adjustFocusedQty(-1),
    onClearCart: () => clearCart(),
    onEscape: () => {
      if (receiptSaleId) setReceiptSaleId(null);
      else if (payOpen) setPayOpen(false);
      else if (cartOpen) setCartOpen(false);
      else scanRef.current?.focus();
    },
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F6" && !modalOpen) {
        e.preventDefault();
        productTableRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    return searchProducts(db, search, PRODUCT_SEARCH_LIMIT);
  }, [db, search]);

  const handleSearchListKey = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!search.trim() || searchResults.length === 0) return false;
      const navKeys = [
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        " ",
      ];
      if (navKeys.includes(e.key)) {
        return productTableRef.current?.handleKey(e) ?? false;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        productTableRef.current?.addFocused();
        return true;
      }
      return false;
    },
    [search, searchResults.length],
  );

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const handleScan = useCallback(
    (code: string) => {
      const product = findProductByBarcode(db, code);
      if (!product) {
        setScanAlert(`Not found: ${code}`);
        setTimeout(() => setScanAlert(null), 3000);
        return;
      }
      setScanAlert(null);
      addToCart(product);
    },
    [db, addToCart],
  );

  const handlePayment = (data: {
    method: import("@/lib/db/types").PaymentMethod;
    tendered?: number;
    reference?: string;
  }) => {
    if (!user) return;
    try {
      const result = completeSale(db, {
        cart: cartLines,
        cashierId: user.id,
        cashierName: user.name,
        paymentMethod: data.method,
        tendered: data.tendered,
        reference: data.reference,
      });
      setPayOpen(false);
      clearCart();
      clearCartDraft(db, user.id);
      setReceiptSaleId(result.sale.id);
      setSearch("");
    } catch (err) {
      setScanAlert(
        err instanceof Error ? err.message : "Could not complete sale. Try again.",
      );
      setTimeout(() => setScanAlert(null), 5000);
    }
  };

  if (!user) return null;

  return (
    <div className="flex h-screen flex-col bg-slate-200 text-sm">
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-2">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-4 w-4 text-emerald-600" aria-hidden />
          <span className="text-xs font-semibold">WamPOS</span>
          <span className="text-[10px] text-slate-500">
            {user.name} · {user.id}
          </span>
        </div>
        <SyncStatus className="scale-90" />
        <div className="flex items-center gap-1">
          <StaffNav />
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 touch-manipulation"
            aria-label="Log out"
            onClick={() => {
              logout();
              router.push("/login");
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </header>

      {scanAlert && (
        <div
          className="shrink-0 bg-emerald-600 px-2 py-1 text-center text-sm font-medium text-white"
          role="status"
          aria-live="polite"
        >
          {scanAlert}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_420px] xl:grid-cols-[1fr_480px]">
        <div className="flex min-h-0 flex-col border-r border-slate-300 bg-white">
          <div className="shrink-0 border-b border-slate-200 px-2 py-1.5">
            <BarcodeScanner
              ref={scanRef}
              onScan={handleScan}
              onSearchChange={setSearch}
              onSearchListKey={handleSearchListKey}
              autoFocus={!modalOpen}
            />
          </div>
          <div ref={productListRef} className="min-h-0 flex-1 overflow-auto outline-none">
            <ProductTable
              ref={productTableRef}
              products={searchResults}
              searchQuery={search}
              onSelect={(p) => addToCart(p)}
            />
          </div>
        </div>

        <div className="hidden min-h-0 lg:block">
          <CartPanel onPay={openPay} payButtonRef={payButtonRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-300 bg-white p-1.5 lg:hidden">
        <Button
          className="h-11 w-full touch-manipulation text-sm"
          onClick={() => setCartOpen(true)}
        >
          Cart ({cartLines.length}) · F4 Pay
        </Button>
      </div>

      <KeyboardHints />

      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="flex h-[88vh] max-w-md flex-col gap-0 p-0">
          <DialogHeader className="border-b px-3 py-2">
            <DialogTitle className="text-sm">Cart</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1">
            <CartPanel onPay={openPay} />
          </div>
        </DialogContent>
      </Dialog>

      <PaymentModal
        open={payOpen}
        onOpenChange={setPayOpen}
        online={online}
        onComplete={handlePayment}
      />

      {receiptSaleId && (
        <ReceiptView saleId={receiptSaleId} onClose={() => setReceiptSaleId(null)} />
      )}
    </div>
  );
}

export default function PosPage() {
  return <PosScreen />;
}
