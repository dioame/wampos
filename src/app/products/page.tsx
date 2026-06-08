"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Package, Plus, Pencil } from "lucide-react";
import { useDb } from "@/components/providers/db-provider";
import { ProductForm } from "@/components/products/ProductForm";
import { CsvImport } from "@/components/products/CsvImport";
import { AccessDenied } from "@/components/auth/AccessDenied";
import { StaffNav } from "@/components/layout/StaffNav";
import { SyncStatus } from "@/components/pos/SyncStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store/auth-store";
import { usePermission } from "@/hooks/use-permission";
import {
  createProduct,
  getAllProducts,
  searchProducts,
  setProductActive,
  updateProduct,
  type ProductInput,
} from "@/lib/db/repositories/products";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/lib/db/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function ProductsScreen() {
  const db = useDb();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const canProducts = usePermission("products");
  const canImport = usePermission("products.import");
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(() => {
    const list = showInactive ? getAllProducts(db, false) : getAllProducts(db, true);
    setProducts(
      search.trim()
        ? searchProducts(db, search, 100).filter((p) => showInactive || p.is_active === 1)
        : list,
    );
  }, [db, search, showInactive]);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  useEffect(() => {
    if (user && canProducts) refresh();
  }, [user, canProducts, refresh]);

  const handleSave = (input: ProductInput) => {
    if (editing) {
      updateProduct(db, editing.id, input);
      setMessage(`Updated "${input.short_name}"`);
    } else {
      createProduct(db, input);
      setMessage(`Added "${input.short_name}"`);
    }
    setEditing(null);
    setAdding(false);
    refresh();
  };

  const handleToggleActive = (p: Product) => {
    const next = p.is_active !== 1;
    setProductActive(db, p.id, next);
    setMessage(next ? `Activated "${p.short_name}"` : `Deactivated "${p.short_name}"`);
    refresh();
  };

  if (!user) return null;

  if (!canProducts) {
    return (
      <div className="flex h-screen flex-col bg-slate-100 text-sm">
        <header className="flex h-9 shrink-0 items-center border-b border-slate-300 bg-white px-2">
          <StaffNav />
        </header>
        <AccessDenied message="Ask a supervisor or administrator for product access." />
      </div>
    );
  }

  const showForm = adding || editing;

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-sm">
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-2">
        <div className="flex items-center gap-2">
          <Link href="/pos">
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Back to POS">
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Package className="h-4 w-4 text-emerald-600" aria-hidden />
          <h1 className="text-xs font-semibold">Products</h1>
        </div>
        <div className="flex items-center gap-2">
          <StaffNav />
          <SyncStatus className="scale-90" />
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-auto p-3">
        {message && (
          <p className="mb-2 rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
            {message}
          </p>
        )}

        {showForm ? (
          <ProductForm
            initial={editing}
            onSave={handleSave}
            onCancel={() => {
              setAdding(false);
              setEditing(null);
            }}
          />
        ) : (
          <>
            {canImport && (
              <div className="mb-3">
                <CsvImport db={db} onDone={(msg) => { setMessage(msg); refresh(); }} />
              </div>
            )}

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU, barcode, name…"
                className="h-9 max-w-xs flex-1"
              />
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                />
                Show inactive
              </label>
              <Button
                size="sm"
                className="h-9"
                onClick={() => {
                  setAdding(true);
                  setMessage("");
                }}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add product
              </Button>
            </div>

            {products.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No products yet. Add one or import a CSV file.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <Table>
                  <TableHeader>
                    <TableRow className="h-8">
                      <TableHead className="text-[10px]">SKU</TableHead>
                      <TableHead className="text-[10px]">Name</TableHead>
                      <TableHead className="text-[10px]">Category</TableHead>
                      <TableHead className="text-right text-[10px]">Price</TableHead>
                      <TableHead className="text-right text-[10px]">Stock</TableHead>
                      <TableHead className="text-[10px]">Status</TableHead>
                      <TableHead className="w-24 text-[10px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((p) => (
                      <TableRow key={p.id} className="h-9">
                        <TableCell className="font-mono text-[11px]">{p.sku}</TableCell>
                        <TableCell className="text-[11px]">
                          <span className="font-medium">{p.short_name}</span>
                          {p.barcode && (
                            <span className="ml-1 text-[10px] text-slate-400">
                              {p.barcode}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-[11px] text-slate-600">
                          {p.category}
                        </TableCell>
                        <TableCell className="text-right text-[11px]">
                          {formatCurrency(p.selling_price)}
                        </TableCell>
                        <TableCell className="text-right text-[11px]">
                          {p.stock_on_hand}
                        </TableCell>
                        <TableCell>
                          <span
                            className={
                              p.is_active === 1
                                ? "text-[10px] text-emerald-600"
                                : "text-[10px] text-slate-400"
                            }
                          >
                            {p.is_active === 1 ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-[10px]"
                              onClick={() => {
                                setEditing(p);
                                setMessage("");
                              }}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-[10px]"
                              onClick={() => handleToggleActive(p)}
                            >
                              {p.is_active === 1 ? "Off" : "On"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function ProductsPage() {
  return <ProductsScreen />;
}
