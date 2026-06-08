"use client";

import { DbProvider } from "./db-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <DbProvider>{children}</DbProvider>;
}
