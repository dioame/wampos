import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AccessDeniedProps {
  title?: string;
  message?: string;
}

export function AccessDenied({
  title = "Access denied",
  message = "Your account does not have permission to view this page.",
}: AccessDeniedProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <ShieldOff className="h-10 w-10 text-slate-400" aria-hidden />
      <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
      <p className="max-w-sm text-xs text-slate-500">{message}</p>
      <Link href="/pos">
        <Button size="sm">Back to POS</Button>
      </Link>
    </div>
  );
}
