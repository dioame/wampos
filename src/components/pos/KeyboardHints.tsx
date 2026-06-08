"use client";

const HINTS = [
  { key: "F2", label: "Scan" },
  { key: "F6", label: "Products" },
  { key: "↑↓", label: "Search pick" },
  { key: "Enter", label: "Add" },
  { key: "F7/F8", label: "− / +" },
  { key: "− +", label: "Qty" },
  { key: "F4", label: "Pay" },
  { key: "Esc", label: "Close" },
];

export function KeyboardHints() {
  return (
    <footer
      className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-0.5 border-t border-slate-300 bg-slate-800 px-2 py-1 text-[10px] text-slate-300"
      aria-label="Keyboard shortcuts"
    >
      {HINTS.map((h) => (
        <span key={h.key} className="inline-flex items-center gap-1">
          <kbd className="rounded border border-slate-600 bg-slate-700 px-1 py-0.5 font-mono text-[10px] text-white">
            {h.key}
          </kbd>
          <span>{h.label}</span>
        </span>
      ))}
    </footer>
  );
}
