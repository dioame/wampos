"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Settings } from "lucide-react";
import { StaffNav } from "@/components/layout/StaffNav";
import { AccessDenied } from "@/components/auth/AccessDenied";
import { SyncStatus } from "@/components/pos/SyncStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store/auth-store";
import { usePermission } from "@/hooks/use-permission";
import { useDb } from "@/components/providers/db-provider";
import {
  getStoreConfig,
  getVatRate,
  saveStoreConfig,
  type StoreConfig,
} from "@/lib/db/repositories/settings";
import { useCartStore } from "@/lib/store/cart-store";

function SettingsScreen() {
  const db = useDb();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const canSettings = usePermission("settings");
  const setVatRate = useCartStore((s) => s.setVatRate);

  const [form, setForm] = useState<StoreConfig | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  useEffect(() => {
    if (user && canSettings) {
      setForm(getStoreConfig(db));
    }
  }, [user, canSettings, db]);

  const set = <K extends keyof StoreConfig>(key: K, value: StoreConfig[K]) => {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setError("");
    if (!form.storeName.trim()) {
      setError("Store name is required.");
      return;
    }
    saveStoreConfig(db, form);
    setVatRate(getVatRate(db));
    window.dispatchEvent(new CustomEvent("wampos:settings-updated"));
    setMessage("Settings saved.");
    setTimeout(() => setMessage(""), 3000);
  };

  if (!user) return null;

  if (!canSettings) {
    return (
      <div className="flex h-screen flex-col bg-slate-100 text-sm">
        <header className="flex h-9 shrink-0 items-center border-b border-slate-300 bg-white px-2">
          <StaffNav />
        </header>
        <AccessDenied message="Store settings are available to supervisors and administrators." />
      </div>
    );
  }

  if (!form) return null;

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-sm">
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-2">
        <div className="flex items-center gap-2">
          <Link href="/pos">
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Back">
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Settings className="h-4 w-4 text-emerald-600" aria-hidden />
          <h1 className="text-xs font-semibold">Store settings</h1>
        </div>
        <div className="flex items-center gap-2">
          <StaffNav />
          <SyncStatus className="scale-90" />
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-auto p-3">
        {message && (
          <p className="mb-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mx-auto max-w-lg space-y-6">
          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Store information
            </h2>
            <div className="space-y-3">
              <Field label="Store name *">
                <Input
                  value={form.storeName}
                  onChange={(e) => set("storeName", e.target.value)}
                  className="h-9"
                  placeholder="Fresh Mart Grocery"
                />
              </Field>
              <Field label="Address">
                <Input
                  value={form.storeAddress}
                  onChange={(e) => set("storeAddress", e.target.value)}
                  className="h-9"
                  placeholder="Street, city, province"
                />
              </Field>
              <Field label="VAT registration TIN">
                <Input
                  value={form.storeTin}
                  onChange={(e) => set("storeTin", e.target.value)}
                  className="h-9 font-mono"
                  placeholder="123-456-789-000"
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={form.storePhone}
                  onChange={(e) => set("storePhone", e.target.value)}
                  className="h-9"
                  placeholder="(043) 123-4567"
                />
              </Field>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              POS & receipts
            </h2>
            <div className="space-y-3">
              <Field label="Terminal ID">
                <Input
                  value={form.terminalId}
                  onChange={(e) => set("terminalId", e.target.value)}
                  className="h-9 font-mono"
                  placeholder="POS-01"
                />
              </Field>
              <Field label="VAT rate (%)">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.vatRatePercent}
                  onChange={(e) =>
                    set("vatRatePercent", parseFloat(e.target.value) || 0)
                  }
                  className="h-9 w-24"
                />
              </Field>
              <Field label="Currency code">
                <Input
                  value={form.currency}
                  onChange={(e) => set("currency", e.target.value.toUpperCase())}
                  className="h-9 w-24 font-mono"
                  placeholder="PHP"
                />
              </Field>
              <Field label="Receipt footer message">
                <Input
                  value={form.receiptFooter}
                  onChange={(e) => set("receiptFooter", e.target.value)}
                  className="h-9"
                  placeholder="Thank you for shopping!"
                />
              </Field>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Operations
            </h2>
            <Field label="Default opening float (cash drawer)">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.openingFloat}
                onChange={(e) =>
                  set("openingFloat", parseFloat(e.target.value) || 0)
                }
                className="h-9 w-32"
              />
            </Field>
            <p className="mt-2 text-[10px] text-slate-500">
              Shown on receipts and reports. Changes apply to new transactions immediately.
            </p>
          </section>

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <Button type="submit" className="h-10 w-full">
            Save settings
          </Button>
        </form>
      </main>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

export default function SettingsPage() {
  return <SettingsScreen />;
}
