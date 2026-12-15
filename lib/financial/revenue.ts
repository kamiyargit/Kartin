import { Currency, IncomePaymentStatus, Prisma } from "@prisma/client";

export type IncomeRow = {
  amount: Prisma.Decimal | bigint | string | number;
  receivedAmount: Prisma.Decimal | bigint | string | number | null;
  currency: Currency;
  paymentStatus: IncomePaymentStatus;
};

export type RevenueCountResult = {
  total: bigint;
  dataQuality: "ok" | "insufficient";
  partialWithoutAmount: number;
};

/** Cash-basis recognized revenue for a single income row. */
export function recognizedRevenueAmount(row: IncomeRow): RevenueCountResult {
  const amount = BigInt(row.amount.toString());
  switch (row.paymentStatus) {
    case IncomePaymentStatus.RECEIVED:
      return { total: amount, dataQuality: "ok", partialWithoutAmount: 0 };
    case IncomePaymentStatus.PARTIAL: {
      if (row.receivedAmount == null) {
        return { total: BigInt(0), dataQuality: "insufficient", partialWithoutAmount: 1 };
      }
      return {
        total: BigInt(row.receivedAmount.toString()),
        dataQuality: "ok",
        partialWithoutAmount: 0,
      };
    }
    case IncomePaymentStatus.PENDING:
    case IncomePaymentStatus.CANCELLED:
    default:
      return { total: BigInt(0), dataQuality: "ok", partialWithoutAmount: 0 };
  }
}

export function sumRecognizedRevenue(
  rows: IncomeRow[],
  currency: Currency,
): { total: bigint; dataQuality: "ok" | "insufficient"; partialWithoutAmount: number } {
  let total = BigInt(0);
  let partialWithoutAmount = 0;
  let insufficient = false;
  for (const row of rows) {
    if (row.currency !== currency) continue;
    const part = recognizedRevenueAmount(row);
    total += part.total;
    partialWithoutAmount += part.partialWithoutAmount;
    if (part.dataQuality === "insufficient") insufficient = true;
  }
  return {
    total,
    dataQuality: insufficient ? "insufficient" : "ok",
    partialWithoutAmount,
  };
}

/** Outstanding receivable amount for income (not counted as revenue). */
export function outstandingIncomeAmount(row: IncomeRow): bigint {
  const amount = BigInt(row.amount.toString());
  switch (row.paymentStatus) {
    case IncomePaymentStatus.PENDING:
      return amount;
    case IncomePaymentStatus.PARTIAL: {
      if (row.receivedAmount == null) return amount;
      const received = BigInt(row.receivedAmount.toString());
      return received >= amount ? BigInt(0) : amount - received;
    }
    default:
      return BigInt(0);
  }
}
