"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDb } from "@/components/providers/db-provider";
import { getStoreConfig, validateLogin } from "@/lib/db/repositories/settings";
import { useAuthStore } from "@/lib/store/auth-store";

function LoginForm() {
  const db = useDb();
  const store = getStoreConfig(db);
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const setSessionOpen = useAuthStore((s) => s.setSessionOpen);
  const [employeeId, setEmployeeId] = useState("C001");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const user = validateLogin(db, employeeId, pin);
    if (!user) {
      setError("Invalid employee ID or PIN");
      setLoading(false);
      return;
    }
    setUser({ id: user.id, name: user.name, role: user.role });
    setSessionOpen(true);
    router.push("/pos");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-4">
      <Card className="w-full max-w-md border-0 shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
            <Store className="h-7 w-7 text-emerald-700" />
          </div>
          <CardTitle className="text-2xl">{store.storeName}</CardTitle>
          <p className="text-sm text-slate-500">WamPOS — Offline First</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Employee ID
              </label>
              <Input
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="C001"
                autoComplete="username"
                autoFocus
                className="h-11 text-base"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">PIN</label>
              <Input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                maxLength={8}
                autoComplete="current-password"
                className="h-11 text-base"
              />
            </div>
            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            )}
            <Button type="submit" className="h-12 w-full touch-manipulation text-base" disabled={loading}>
              {loading ? "Signing in…" : "Open Register"}
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-slate-400">
            C001 / 1234 cashier · S001 / 5678 supervisor · A001 / 0000 admin
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return <LoginForm />;
}
