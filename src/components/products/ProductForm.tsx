"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Product, VatClass } from "@/lib/db/types";
import type { ProductInput } from "@/lib/db/repositories/products";

const CATEGORIES = [
  "Beverages",
  "Bakery",
  "Dairy & Chilled",
  "Dry Groceries",
  "Fresh Produce",
  "Frozen Foods",
  "Meat & Poultry",
  "Seafood",
  "Personal Care",
  "Household",
];

interface ProductFormProps {
  initial?: Product | null;
  onSave: (input: ProductInput) => void;
  onCancel: () => void;
}

const empty = (): ProductInput => ({
  sku: "",
  barcode: "",
  name: "",
  short_name: "",
  category: CATEGORIES[0],
  brand: "",
  uom: "EA",
  cost_price: 0,
  selling_price: 0,
  vat_class: "vatable",
  stock_on_hand: 0,
  min_stock: 10,
  is_weighed: false,
  price_per_kg: null,
  is_active: true,
});

function fromProduct(p: Product): ProductInput {
  return {
    sku: p.sku,
    barcode: p.barcode,
    name: p.name,
    short_name: p.short_name,
    category: p.category,
    brand: p.brand,
    uom: p.uom,
    cost_price: p.cost_price,
    selling_price: p.selling_price,
    vat_class: p.vat_class,
    stock_on_hand: p.stock_on_hand,
    min_stock: p.min_stock,
    is_weighed: p.is_weighed === 1,
    price_per_kg: p.price_per_kg,
    is_active: p.is_active === 1,
  };
}

export function ProductForm({ initial, onSave, onCancel }: ProductFormProps) {
  const [form, setForm] = useState<ProductInput>(initial ? fromProduct(initial) : empty());
  const [error, setError] = useState("");

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.sku.trim() || !form.name.trim() || !form.short_name.trim()) {
      setError("SKU, name, and short name are required.");
      return;
    }
    if (form.selling_price <= 0) {
      setError("Selling price must be greater than zero.");
      return;
    }
    try {
      onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h2 className="text-sm font-semibold text-slate-800">
        {initial ? "Edit product" : "New product"}
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="SKU *">
          <Input
            value={form.sku}
            onChange={(e) => set("sku", e.target.value)}
            placeholder="GR-001234"
            className="h-9"
          />
        </Field>
        <Field label="Barcode">
          <Input
            value={form.barcode ?? ""}
            onChange={(e) => set("barcode", e.target.value)}
            placeholder="4800016004543"
            className="h-9"
          />
        </Field>
        <Field label="Full name *" className="sm:col-span-2">
          <Input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            className="h-9"
          />
        </Field>
        <Field label="Short name (POS) *">
          <Input
            value={form.short_name}
            onChange={(e) => set("short_name", e.target.value)}
            className="h-9"
          />
        </Field>
        <Field label="Category *">
          <select
            value={form.category}
            onChange={(e) => set("category", e.target.value)}
            className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Brand">
          <Input
            value={form.brand ?? ""}
            onChange={(e) => set("brand", e.target.value)}
            className="h-9"
          />
        </Field>
        <Field label="UOM">
          <Input
            value={form.uom ?? "EA"}
            onChange={(e) => set("uom", e.target.value)}
            placeholder="EA, KG, LTR"
            className="h-9"
          />
        </Field>
        <Field label="Cost price">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.cost_price || ""}
            onChange={(e) => set("cost_price", parseFloat(e.target.value) || 0)}
            className="h-9"
          />
        </Field>
        <Field label="Selling price *">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.selling_price || ""}
            onChange={(e) => set("selling_price", parseFloat(e.target.value) || 0)}
            className="h-9"
          />
        </Field>
        <Field label="Stock on hand">
          <Input
            type="number"
            min="0"
            value={form.stock_on_hand}
            onChange={(e) => set("stock_on_hand", parseInt(e.target.value, 10) || 0)}
            className="h-9"
          />
        </Field>
        <Field label="Min stock">
          <Input
            type="number"
            min="0"
            value={form.min_stock ?? 10}
            onChange={(e) => set("min_stock", parseInt(e.target.value, 10) || 0)}
            className="h-9"
          />
        </Field>
        <Field label="VAT class">
          <select
            value={form.vat_class}
            onChange={(e) => set("vat_class", e.target.value as VatClass)}
            className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm"
          >
            <option value="vatable">Vatable (12%)</option>
            <option value="exempt">VAT exempt</option>
            <option value="zero_rated">Zero rated</option>
          </select>
        </Field>
        <Field label="Options" className="sm:col-span-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_weighed}
              onChange={(e) => set("is_weighed", e.target.checked)}
            />
            Weighed item (price per kg)
          </label>
          {form.is_weighed && (
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="Price per kg"
              value={form.price_per_kg ?? ""}
              onChange={(e) =>
                set("price_per_kg", parseFloat(e.target.value) || null)
              }
              className="mt-2 h-9"
            />
          )}
          {initial && (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active !== false}
                onChange={(e) => set("is_active", e.target.checked)}
              />
              Active (show on POS)
            </label>
          )}
        </Field>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-2 py-1 text-sm text-red-700">{error}</p>
      )}

      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          {initial ? "Update product" : "Save product"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}
