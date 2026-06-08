"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StaffUser, StaffUserInput } from "@/lib/auth/types";
import { ROLE_LABELS, STAFF_ROLES, type StaffRole } from "@/lib/auth/roles";

interface UserFormProps {
  initial?: StaffUser | null;
  onSave: (input: StaffUserInput) => void;
  onCancel: () => void;
}

const empty = (): StaffUserInput => ({
  id: "",
  pin: "",
  name: "",
  role: "cashier",
  active: true,
});

function fromUser(u: StaffUser): StaffUserInput {
  return {
    id: u.id,
    pin: u.pin,
    name: u.name,
    role: u.role,
    active: u.active,
  };
}

export function UserForm({ initial, onSave, onCancel }: UserFormProps) {
  const [form, setForm] = useState<StaffUserInput>(initial ? fromUser(initial) : empty());
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save user");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h2 className="text-sm font-semibold text-slate-800">
        {initial ? "Edit staff" : "New staff"}
      </h2>

      <label>
        <span className="mb-1 block text-xs font-medium text-slate-600">Employee ID *</span>
        <Input
          value={form.id}
          onChange={(e) =>
            setForm((f) => ({ ...f, id: e.target.value.toUpperCase() }))
          }
          disabled={!!initial}
          placeholder="C002"
          className="h-9 font-mono"
        />
      </label>
      <label>
        <span className="mb-1 block text-xs font-medium text-slate-600">Full name *</span>
        <Input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          className="h-9"
        />
      </label>
      <label>
        <span className="mb-1 block text-xs font-medium text-slate-600">PIN *</span>
        <Input
          type="password"
          inputMode="numeric"
          value={form.pin}
          onChange={(e) => setForm((f) => ({ ...f, pin: e.target.value }))}
          maxLength={8}
          className="h-9"
        />
      </label>
      <label>
        <span className="mb-1 block text-xs font-medium text-slate-600">Role *</span>
        <select
          value={form.role}
          onChange={(e) =>
            setForm((f) => ({ ...f, role: e.target.value as StaffRole }))
          }
          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm"
        >
          {STAFF_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <p className="mt-1 text-[10px] text-slate-500">
          Cashier: POS · Supervisor: reports, products, settings · Admin: staff
        </p>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.active}
          onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
        />
        Active (can sign in)
      </label>

      {error && (
        <p className="rounded-md bg-red-50 px-2 py-1 text-sm text-red-700">{error}</p>
      )}

      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          {initial ? "Update" : "Save"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
