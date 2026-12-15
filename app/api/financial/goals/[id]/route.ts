import { AppModuleKey, FinancialGoalPeriodPreset } from "@prisma/client";
import { requireModule, jsonError } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { updateGoalSchema } from "@/lib/validation/financial";
import { endDateFromPreset } from "@/lib/financial/goal-period";
import { mapFinancialGoal } from "@/lib/financial/goal-mapper";
import { validateDateAgainstAppSettings } from "@/lib/app-settings";
import { writeAuditLog } from "@/lib/audit";
import { computeGoalProgressForGoal } from "@/lib/financial/goal-progress";

async function loadGoal(id: string) {
  return prisma.financialGoal.findFirst({ where: { id, deletedAt: null } });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireModule(AppModuleKey.FINANCIAL);
    const { id } = await params;
    const goal = await loadGoal(id);
    if (!goal) throw new Error("NOT_FOUND");
    return Response.json({
      goal: mapFinancialGoal(goal),
      progress: await computeGoalProgressForGoal(goal),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireModule(AppModuleKey.FINANCIAL);
    const { id } = await params;
    const existing = await loadGoal(id);
    if (!existing) throw new Error("NOT_FOUND");

    const body = await req.json();
    const parsed = updateGoalSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "داده نامعتبر است." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.type !== undefined) data.type = parsed.data.type;
    if (parsed.data.targetAmount !== undefined) {
      let target: bigint;
      try {
        target = BigInt(parsed.data.targetAmount);
      } catch {
        return Response.json({ error: "مبلغ هدف نامعتبر است." }, { status: 400 });
      }
      if (target <= BigInt(0)) {
        return Response.json({ error: "مبلغ هدف باید بزرگ‌تر از صفر باشد." }, { status: 400 });
      }
      data.targetAmount = parsed.data.targetAmount;
    }
    if (parsed.data.currency !== undefined) data.currency = parsed.data.currency;
    if (parsed.data.description !== undefined) data.description = parsed.data.description;

    const startDate = parsed.data.startDate ? new Date(parsed.data.startDate) : existing.startDate;
    if (parsed.data.startDate) {
      const v = await validateDateAgainstAppSettings(startDate);
      if (!v.ok) return Response.json({ error: v.message }, { status: 400 });
      data.startDate = startDate;
    }

    const periodPreset = parsed.data.periodPreset ?? existing.periodPreset;
    if (parsed.data.periodPreset !== undefined) data.periodPreset = periodPreset;

    if (
      parsed.data.periodPreset !== undefined ||
      parsed.data.startDate !== undefined ||
      parsed.data.endDate !== undefined
    ) {
      try {
        data.endDate = endDateFromPreset(
          startDate,
          periodPreset,
          parsed.data.endDate
            ? new Date(parsed.data.endDate)
            : periodPreset === FinancialGoalPeriodPreset.CUSTOM
              ? existing.endDate
              : null,
        );
      } catch {
        return Response.json({ error: "تاریخ پایان برای دوره سفارشی الزامی است." }, { status: 400 });
      }
    }

    const goal = await prisma.financialGoal.update({
      where: { id },
      data,
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "financial_goal.updated",
      targetType: "financial_goal",
      targetId: goal.id,
      outcome: "success",
    });

    return Response.json({
      goal: mapFinancialGoal(goal),
      progress: await computeGoalProgressForGoal(goal),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireModule(AppModuleKey.FINANCIAL);
    const { id } = await params;
    const existing = await loadGoal(id);
    if (!existing) throw new Error("NOT_FOUND");

    await prisma.financialGoal.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "financial_goal.deleted",
      targetType: "financial_goal",
      targetId: id,
      outcome: "success",
    });

    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
