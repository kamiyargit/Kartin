import { Currency, FinancialGoalPeriodPreset, FinancialGoalType } from "@prisma/client";
import { z } from "zod";

export const createGoalSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.nativeEnum(FinancialGoalType),
  targetAmount: z.union([z.string(), z.number()]).transform((v) => String(v)),
  currency: z.nativeEnum(Currency).optional().default(Currency.TOMAN),
  periodPreset: z.nativeEnum(FinancialGoalPeriodPreset),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  description: z.string().trim().max(2000).optional().nullable(),
});

export const updateGoalSchema = createGoalSchema.partial();

export const reportsSummaryQuerySchema = z.object({
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  currency: z.nativeEnum(Currency).optional().default(Currency.TOMAN),
});
