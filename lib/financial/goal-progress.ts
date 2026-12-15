import {
  Currency,
  FinancialGoalType,
  type FinancialGoal,
} from "@prisma/client";
import dayjs from "dayjs";
import { prisma } from "@/lib/prisma";
import { sumRecognizedRevenue, type IncomeRow } from "@/lib/financial/revenue";

export type ScheduleStatus = "ahead" | "on_track" | "behind";

export type GoalProgress = {
  targetAmount: string;
  actualAmount: string;
  percent: number;
  remainingAmount: string;
  timeRemainingDays: number;
  elapsedRatio: number;
  expectedPercent: number;
  scheduleStatus: ScheduleStatus;
  dataQuality: "ok" | "insufficient";
  dataQualityMessage?: string;
};

function clampPercent(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

export function computeScheduleStatus(actualPercent: number, expectedPercent: number): ScheduleStatus {
  const delta = actualPercent - expectedPercent;
  if (delta >= 5) return "ahead";
  if (delta <= -5) return "behind";
  return "on_track";
}

export function computeGoalProgressFromActual(
  goal: Pick<FinancialGoal, "targetAmount" | "currency" | "startDate" | "endDate">,
  actual: bigint,
  dataQuality: "ok" | "insufficient",
  now = new Date(),
): GoalProgress {
  const target = BigInt(goal.targetAmount.toString());
  const start = dayjs(goal.startDate).startOf("day");
  const end = dayjs(goal.endDate).endOf("day");
  const today = dayjs(now);

  const totalMs = Math.max(1, end.diff(start));
  const elapsedMs = Math.min(totalMs, Math.max(0, today.diff(start)));
  const elapsedRatio = elapsedMs / totalMs;
  const expectedPercent = clampPercent(elapsedRatio * 100);

  const percent =
    target <= BigInt(0) ? 0 : clampPercent(Number((actual * BigInt(100)) / target));

  const remaining = actual >= target ? BigInt(0) : target - actual;
  const timeRemainingDays = Math.max(0, end.diff(today, "day"));

  const scheduleStatus = computeScheduleStatus(percent, expectedPercent);

  return {
    targetAmount: target.toString(),
    actualAmount: actual.toString(),
    percent,
    remainingAmount: remaining.toString(),
    timeRemainingDays,
    elapsedRatio,
    expectedPercent,
    scheduleStatus,
    dataQuality,
    dataQualityMessage:
      dataQuality === "insufficient"
        ? "برخی درآمدهای با وضعیت «بخشی» مبلغ دریافتی ندارند؛ پیشرفت ممکن است کامل نباشد."
        : undefined,
  };
}

async function sumExpensesInRange(
  currency: Currency,
  start: Date,
  end: Date,
): Promise<bigint> {
  const rows = await prisma.expense.groupBy({
    by: ["currency"],
    where: {
      deletedAt: null,
      currency,
      factorDate: { gte: start, lte: end },
    },
    _sum: { amount: true },
  });
  const row = rows.find((r) => r.currency === currency);
  return BigInt((row?._sum.amount ?? 0).toString());
}

async function fetchIncomeRowsInRange(start: Date, end: Date): Promise<IncomeRow[]> {
  return prisma.incomeRecord.findMany({
    where: {
      deletedAt: null,
      incomeDate: { gte: start, lte: end },
    },
    select: {
      amount: true,
      receivedAmount: true,
      currency: true,
      paymentStatus: true,
    },
  });
}

export async function computeGoalProgressForGoal(
  goal: FinancialGoal,
  now = new Date(),
): Promise<GoalProgress> {
  const start = goal.startDate;
  const end = goal.endDate;
  const currency = goal.currency;

  const incomeRows = await fetchIncomeRowsInRange(start, end);
  const revenue = sumRecognizedRevenue(incomeRows, currency);
  const expenses = await sumExpensesInRange(currency, start, end);

  let actual = BigInt(0);
  const dataQuality = revenue.dataQuality;

  switch (goal.type) {
    case FinancialGoalType.REVENUE:
      actual = revenue.total;
      break;
    case FinancialGoalType.NET_PROFIT:
    case FinancialGoalType.SAVINGS:
      actual = revenue.total - expenses;
      if (actual < BigInt(0)) actual = BigInt(0);
      break;
    case FinancialGoalType.OTHER:
      actual = revenue.total;
      break;
    default:
      actual = revenue.total;
  }

  return computeGoalProgressFromActual(goal, actual, dataQuality, now);
}
