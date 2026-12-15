import { Currency, InvoiceStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sumSettledOnShare } from "@/lib/financier-payments";
import {
  outstandingIncomeAmount,
  sumRecognizedRevenue,
  type IncomeRow,
} from "@/lib/financial/revenue";

export type PeriodRange = { start: Date; end: Date };

export async function sumExpensesByCurrency(
  where: Prisma.ExpenseWhereInput,
): Promise<Record<Currency, bigint>> {
  const rows = await prisma.expense.groupBy({
    by: ["currency"],
    where,
    _sum: { amount: true },
  });
  const totals: Record<Currency, bigint> = { TOMAN: BigInt(0), USD: BigInt(0) };
  for (const row of rows) {
    totals[row.currency] = BigInt((row._sum.amount ?? 0).toString());
  }
  return totals;
}

export async function fetchIncomeRows(where: Prisma.IncomeRecordWhereInput): Promise<IncomeRow[]> {
  return prisma.incomeRecord.findMany({
    where,
    select: {
      amount: true,
      receivedAmount: true,
      currency: true,
      paymentStatus: true,
    },
  });
}

export async function sumOutstandingReceivables(currency: Currency): Promise<bigint> {
  const incomeRows = await prisma.incomeRecord.findMany({
    where: { deletedAt: null, currency },
    select: {
      amount: true,
      receivedAmount: true,
      currency: true,
      paymentStatus: true,
    },
  });
  let total = BigInt(0);
  for (const row of incomeRows) {
    if (row.currency !== currency) continue;
    total += outstandingIncomeAmount(row);
  }

  const invoices = await prisma.invoice.findMany({
    where: {
      deletedAt: null,
      currency,
      status: { in: [InvoiceStatus.SENT, InvoiceStatus.OVERDUE] },
      incomeId: null,
    },
    select: { subtotal: true },
  });
  for (const inv of invoices) {
    total += BigInt(inv.subtotal.toString());
  }
  return total;
}

export async function sumOutstandingPayables(): Promise<bigint> {
  const shareRows = await prisma.expenseFinancierShare.findMany({
    where: { expense: { deletedAt: null } },
    include: { payments: { select: { amount: true, kind: true } } },
  });
  let unpaid = BigInt(0);
  for (const row of shareRows) {
    const amount = BigInt(row.amount.toString());
    const settled = sumSettledOnShare(
      row.payments.map((p) => ({ amount: p.amount.toString(), kind: p.kind })),
    );
    if (settled < amount) unpaid += amount - settled;
  }
  return unpaid;
}

export type PeriodFinancialSummary = {
  currency: Currency;
  revenueActual: string;
  expensesActual: string;
  netProfit: string;
  receivablesOutstanding: string;
  payablesOutstanding: string;
  revenueDataQuality: "ok" | "insufficient";
};

export async function buildPeriodSummary(
  range: PeriodRange,
  currency: Currency,
): Promise<PeriodFinancialSummary> {
  const expenseWhere: Prisma.ExpenseWhereInput = {
    deletedAt: null,
    currency,
    factorDate: { gte: range.start, lte: range.end },
  };
  const expenseTotals = await sumExpensesByCurrency(expenseWhere);
  const expenses = expenseTotals[currency];

  const incomeRows = await fetchIncomeRows({
    deletedAt: null,
    currency,
    incomeDate: { gte: range.start, lte: range.end },
  });
  const revenue = sumRecognizedRevenue(incomeRows, currency);

  const net = revenue.total - expenses;

  const receivables = await sumOutstandingReceivables(currency);
  const payables = await sumOutstandingPayables();

  return {
    currency,
    revenueActual: revenue.total.toString(),
    expensesActual: expenses.toString(),
    netProfit: net.toString(),
    receivablesOutstanding: receivables.toString(),
    payablesOutstanding: payables.toString(),
    revenueDataQuality: revenue.dataQuality,
  };
}
