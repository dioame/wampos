"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useDb } from "@/components/providers/db-provider";
import { getSalesHistory } from "@/lib/db/repositories/sales";
import type { Sale } from "@/lib/db/types";

/** Loads sales from SQLite and refreshes when the history page is shown or a sale completes. */
export function useSalesHistory(limit = 50) {
  const db = useDb();
  const pathname = usePathname();
  const [sales, setSales] = useState<Sale[]>([]);

  const refresh = useCallback(() => {
    setSales(getSalesHistory(db, limit));
  }, [db, limit]);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const onSale = () => refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("wampos:sale-completed", onSale);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("wampos:sale-completed", onSale);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return { sales, refresh };
}
