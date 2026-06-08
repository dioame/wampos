"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, History, Package, Settings, ShoppingCart, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/hooks/use-permission";

export function StaffNav() {
  const pathname = usePathname();
  const canReports = usePermission("reports");
  const canProducts = usePermission("products");
  const canSettings = usePermission("settings");
  const canUsers = usePermission("users");

  const linkClass = (href: string) =>
    pathname === href ? "bg-emerald-50 text-emerald-800" : "";

  return (
    <nav className="flex items-center gap-1" aria-label="Staff navigation">
      <Link href="/pos">
        <Button
          variant="outline"
          size="sm"
          className={`h-9 touch-manipulation px-2 text-xs ${linkClass("/pos")}`}
        >
          <ShoppingCart className="mr-1 h-3 w-3" aria-hidden />
          POS
        </Button>
      </Link>
      <Link href="/history">
        <Button
          variant="outline"
          size="sm"
          className={`h-9 touch-manipulation px-2 text-xs ${linkClass("/history")}`}
        >
          <History className="mr-1 h-3 w-3" aria-hidden />
          History
        </Button>
      </Link>
      {canReports && (
        <Link href="/reports">
          <Button
            variant="outline"
            size="sm"
            className={`h-9 touch-manipulation px-2 text-xs ${linkClass("/reports")}`}
          >
            <BarChart3 className="mr-1 h-3 w-3" aria-hidden />
            Reports
          </Button>
        </Link>
      )}
      {canProducts && (
        <Link href="/products">
          <Button
            variant="outline"
            size="sm"
            className={`h-9 touch-manipulation px-2 text-xs ${linkClass("/products")}`}
          >
            <Package className="mr-1 h-3 w-3" aria-hidden />
            Products
          </Button>
        </Link>
      )}
      {canSettings && (
        <Link href="/settings">
          <Button
            variant="outline"
            size="sm"
            className={`h-9 touch-manipulation px-2 text-xs ${linkClass("/settings")}`}
          >
            <Settings className="mr-1 h-3 w-3" aria-hidden />
            Settings
          </Button>
        </Link>
      )}
      {canUsers && (
        <Link href="/users">
          <Button
            variant="outline"
            size="sm"
            className={`h-9 touch-manipulation px-2 text-xs ${linkClass("/users")}`}
          >
            <Users className="mr-1 h-3 w-3" aria-hidden />
            Staff
          </Button>
        </Link>
      )}
    </nav>
  );
}
