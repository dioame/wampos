"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Pencil, Users } from "lucide-react";
import { useDb } from "@/components/providers/db-provider";
import { UserForm } from "@/components/users/UserForm";
import { AccessDenied } from "@/components/auth/AccessDenied";
import { StaffNav } from "@/components/layout/StaffNav";
import { SyncStatus } from "@/components/pos/SyncStatus";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store/auth-store";
import { usePermission } from "@/hooks/use-permission";
import {
  createStaffUser,
  getStaffUsers,
  setStaffUserActive,
  updateStaffUser,
} from "@/lib/db/repositories/users";
import type { StaffUser, StaffUserInput } from "@/lib/auth/types";
import { ROLE_LABELS } from "@/lib/auth/roles";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function UsersScreen() {
  const db = useDb();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const canManage = usePermission("users");
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [editing, setEditing] = useState<StaffUser | null>(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(() => {
    setStaff(getStaffUsers(db));
  }, [db]);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  useEffect(() => {
    if (user && canManage) refresh();
  }, [user, canManage, refresh]);

  const handleSave = (input: StaffUserInput) => {
    if (editing) {
      updateStaffUser(db, editing.id, {
        pin: input.pin,
        name: input.name,
        role: input.role,
        active: input.active,
      });
      setMessage(`Updated ${input.name}`);
    } else {
      createStaffUser(db, input);
      setMessage(`Added ${input.name}`);
    }
    setEditing(null);
    setAdding(false);
    refresh();
  };

  if (!user) return null;

  if (!canManage) {
    return (
      <div className="flex h-screen flex-col bg-slate-100 text-sm">
        <header className="flex h-9 shrink-0 items-center border-b border-slate-300 bg-white px-2">
          <StaffNav />
        </header>
        <AccessDenied message="Only administrators can manage staff accounts." />
      </div>
    );
  }

  const showForm = adding || editing;

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-sm">
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-slate-300 bg-white px-2">
        <div className="flex items-center gap-2">
          <Link href="/pos">
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Back">
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Users className="h-4 w-4 text-emerald-600" aria-hidden />
          <h1 className="text-xs font-semibold">Staff</h1>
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
          <UserForm
            initial={editing}
            onSave={handleSave}
            onCancel={() => {
              setAdding(false);
              setEditing(null);
            }}
          />
        ) : (
          <>
            <div className="mb-3 flex items-center gap-2">
              <Button
                size="sm"
                className="h-9"
                onClick={() => {
                  setAdding(true);
                  setMessage("");
                }}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add staff
              </Button>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <Table>
                <TableHeader>
                  <TableRow className="h-8">
                    <TableHead className="text-[10px]">ID</TableHead>
                    <TableHead className="text-[10px]">Name</TableHead>
                    <TableHead className="text-[10px]">Role</TableHead>
                    <TableHead className="text-[10px]">Status</TableHead>
                    <TableHead className="w-24 text-[10px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staff.map((s) => (
                    <TableRow key={s.id} className="h-9">
                      <TableCell className="font-mono text-[11px]">{s.id}</TableCell>
                      <TableCell className="text-[11px]">{s.name}</TableCell>
                      <TableCell className="text-[11px]">
                        {ROLE_LABELS[s.role]}
                      </TableCell>
                      <TableCell>
                        <span
                          className={
                            s.active
                              ? "text-[10px] text-emerald-600"
                              : "text-[10px] text-slate-400"
                          }
                        >
                          {s.active ? "Active" : "Inactive"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => {
                              setEditing(s);
                              setMessage("");
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-[10px]"
                            disabled={s.id === user.id && s.active}
                            onClick={() => {
                              try {
                                setStaffUserActive(db, s.id, !s.active);
                                setMessage(
                                  !s.active
                                    ? `Activated ${s.name}`
                                    : `Deactivated ${s.name}`,
                                );
                                refresh();
                              } catch (err) {
                                setMessage(
                                  err instanceof Error ? err.message : "Failed",
                                );
                              }
                            }}
                          >
                            {s.active ? "Off" : "On"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function UsersPage() {
  return <UsersScreen />;
}
