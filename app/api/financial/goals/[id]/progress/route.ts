import { AppModuleKey } from "@prisma/client";
import { requireModule, jsonError } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { mapFinancialGoal } from "@/lib/financial/goal-mapper";
import { computeGoalProgressForGoal } from "@/lib/financial/goal-progress";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireModule(AppModuleKey.FINANCIAL);
    const { id } = await params;
    const goal = await prisma.financialGoal.findFirst({ where: { id, deletedAt: null } });
    if (!goal) throw new Error("NOT_FOUND");
    return Response.json({
      goal: mapFinancialGoal(goal),
      progress: await computeGoalProgressForGoal(goal),
    });
  } catch (error) {
    return jsonError(error);
  }
}
