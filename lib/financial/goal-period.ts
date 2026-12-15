import { FinancialGoalPeriodPreset } from "@prisma/client";
import dayjs from "dayjs";

export function addMonthsToDate(start: Date, months: number): Date {
  return dayjs(start).add(months, "month").toDate();
}

export function endDateFromPreset(
  startDate: Date,
  preset: FinancialGoalPeriodPreset,
  customEndDate?: Date | null,
): Date {
  switch (preset) {
    case FinancialGoalPeriodPreset.THREE_MONTHS:
      return addMonthsToDate(startDate, 3);
    case FinancialGoalPeriodPreset.SIX_MONTHS:
      return addMonthsToDate(startDate, 6);
    case FinancialGoalPeriodPreset.ONE_YEAR:
      return addMonthsToDate(startDate, 12);
    case FinancialGoalPeriodPreset.TWO_YEARS:
      return addMonthsToDate(startDate, 24);
    case FinancialGoalPeriodPreset.THREE_YEARS:
      return addMonthsToDate(startDate, 36);
    case FinancialGoalPeriodPreset.CUSTOM:
      if (!customEndDate) {
        throw new Error("CUSTOM_END_REQUIRED");
      }
      return customEndDate;
    default:
      return addMonthsToDate(startDate, 6);
  }
}
