import { AppModuleKey } from "@prisma/client";
import { requireModule, jsonError } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { createGoalSchema } from "@/lib/validation/financial";
import { endDateFromPreset } from "@/lib/financial/goal-period";
import { mapFinancialGoal } from "@/lib/financial/goal-mapper";
import { buildPaginatedResult, parsePaginationParams } from "@/lib/pagination";
import { validateDateAgainstAppSettings } from "@/lib/app-settings";
import { writeAuditLog } from "@/lib/audit";
import { computeGoalProgressForGoal } from "@/lib/financial/goal-progress";

export async function GET(req: Request) {
  try {
    await requireModule(AppModuleKey.FINANCIAL);
    const { searchParams } = new URL(req.url);
    const { page, pageSize, skip, take } = parsePaginationParams(searchParams);

    const where = { deletedAt: null };
    const [items, total] = await Promise.all([
      prisma.financialGoal.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.financialGoal.count({ where }),
    ]);

    const withProgress = await Promise.all(
      items.map(async (goal) => ({
        goal: mapFinancialGoal(goal),
        progress: await computeGoalProgressForGoal(goal),
      })),
    );

    return Response.json({
      ...buildPaginatedResult(withProgress, total, page, pageSize),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireModule(AppModuleKey.FINANCIAL);
    const body = await req.json();
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "داده نامعتبر است." }, { status: 400 });
    }

    const startDate = new Date(parsed.data.startDate);
    const startValidation = await validateDateAgainstAppSettings(startDate);
    if (!startValidation.ok) {
      return Response.json({ error: startValidation.message }, { status: 400 });
    }

    let endDate: Date;
    try {
      endDate = endDateFromPreset(
        startDate,
        parsed.data.periodPreset,
        parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      );
    } catch {
      return Response.json({ error: "تاریخ پایان برای دوره سفارشی الزامی است." }, { status: 400 });
    }

    if (endDate <= startDate) {
      return Response.json({ error: "تاریخ پایان باید بعد از تاریخ شروع باشد." }, { status: 400 });
    }

    let targetAmount: bigint;
    try {
      targetAmount = BigInt(parsed.data.targetAmount);
    } catch {
      return Response.json({ error: "مبلغ هدف نامعتبر است." }, { status: 400 });
    }
    if (targetAmount <= BigInt(0)) {
      return Response.json({ error: "مبلغ هدف باید بزرگ‌تر از صفر باشد." }, { status: 400 });
    }

    const goal = await prisma.financialGoal.create({
      data: {
        title: parsed.data.title,
        type: parsed.data.type,
        targetAmount: parsed.data.targetAmount,
        currency: parsed.data.currency,
        periodPreset: parsed.data.periodPreset,
        startDate,
        endDate,
        description: parsed.data.description ?? null,
        createdByUserId: session.user.id,
      },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "financial_goal.created",
      targetType: "financial_goal",
      targetId: goal.id,
      outcome: "success",
    });

    return Response.json(
      {
        goal: mapFinancialGoal(goal),
        progress: await computeGoalProgressForGoal(goal),
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
