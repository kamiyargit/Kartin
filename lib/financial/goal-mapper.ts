import type { FinancialGoal } from "@prisma/client";
import { gregorianToJalali, toGregorianString } from "@/lib/dates";

export type FinancialGoalDTO = {
  id: string;
  title: string;
  type: FinancialGoal["type"];
  targetAmount: string;
  currency: FinancialGoal["currency"];
  periodPreset: FinancialGoal["periodPreset"];
  startDate: string;
  startDateJalali: string;
  endDate: string;
  endDateJalali: string;
  description: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
};

export function mapFinancialGoal(goal: FinancialGoal): FinancialGoalDTO {
  const start = toGregorianString(goal.startDate);
  const end = toGregorianString(goal.endDate);
  return {
    id: goal.id,
    title: goal.title,
    type: goal.type,
    targetAmount: goal.targetAmount.toString(),
    currency: goal.currency,
    periodPreset: goal.periodPreset,
    startDate: start,
    startDateJalali: gregorianToJalali(start),
    endDate: end,
    endDateJalali: gregorianToJalali(end),
    description: goal.description,
    createdByUserId: goal.createdByUserId,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
  };
}
