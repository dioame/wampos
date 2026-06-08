"use client";

import { useRef, useState } from "react";
import { Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseProductsCsv, PRODUCT_CSV_TEMPLATE } from "@/lib/products/parse-csv";
import { bulkImportProducts } from "@/lib/db/repositories/products";
import type { SqliteDb } from "@/lib/db/client";

interface CsvImportProps {
  db: SqliteDb;
  onDone: (summary: string) => void;
}

export function CsvImport({ db, onDone }: CsvImportProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [upsert, setUpsert] = useState(true);

  const downloadTemplate = () => {
    const blob = new Blob([PRODUCT_CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wampos-products-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (file: File) => {
    setImporting(true);
    try {
      const text = await file.text();
      const { rows, errors: parseErrors } = parseProductsCsv(text);
      if (rows.length === 0) {
        onDone(parseErrors.join(" ") || "No valid rows in file.");
        return;
      }
      const result = bulkImportProducts(db, rows, upsert ? "upsert" : "create");
      const allErrors = [...parseErrors, ...result.errors].slice(0, 8);
      const errNote = allErrors.length ? ` Issues: ${allErrors.join("; ")}` : "";
      onDone(
        `Import done — ${result.created} added, ${result.updated} updated, ${result.skipped} skipped.${errNote}`,
      );
    } catch {
      onDone("Could not read CSV file.");
    } finally {
      setImporting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <label className="flex items-center gap-1.5 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={upsert}
          onChange={(e) => setUpsert(e.target.checked)}
        />
        Update existing SKUs
      </label>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 text-xs"
        disabled={importing}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="mr-1 h-3.5 w-3.5" />
        {importing ? "Importing…" : "Import CSV"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 text-xs"
        onClick={downloadTemplate}
      >
        <Download className="mr-1 h-3.5 w-3.5" />
        Template
      </Button>
    </div>
  );
}
