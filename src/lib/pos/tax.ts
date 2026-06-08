export type VatClass = "vatable" | "exempt" | "zero_rated";

const DEFAULT_VAT_RATE = 0.12;

export interface TaxBreakdown {
  subtotal: number;
  vatableSales: number;
  vatExemptSales: number;
  vatAmount: number;
  total: number;
}

export interface TaxLine {
  lineTotal: number;
  vatClass: VatClass;
}

/** VAT-inclusive pricing (Philippines grocery standard). */
export function calculateTaxBreakdown(
  lines: TaxLine[],
  discountTotal = 0,
  vatRate = DEFAULT_VAT_RATE,
): TaxBreakdown {
  const rate = vatRate > 0 ? vatRate : DEFAULT_VAT_RATE;
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const ratio = subtotal > 0 ? Math.max(0, subtotal - discountTotal) / subtotal : 0;

  let vatableSales = 0;
  let vatExemptSales = 0;

  for (const line of lines) {
    const adjusted = line.lineTotal * ratio;
    if (line.vatClass === "vatable") {
      vatableSales += adjusted;
    } else {
      vatExemptSales += adjusted;
    }
  }

  const vatAmount = vatableSales > 0 ? vatableSales - vatableSales / (1 + rate) : 0;
  const netVatable = vatableSales - vatAmount;

  return {
    subtotal,
    vatableSales: netVatable,
    vatExemptSales,
    vatAmount,
    total: Math.max(0, subtotal - discountTotal),
  };
}
