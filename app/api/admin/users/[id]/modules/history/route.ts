import { requireAdmin, jsonError } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { MODULE_REGISTRY } from "@/lib/modules/registry";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: targetUserId } = await params;
    const rows = await prisma.moduleAccessChange.findMany({
      where: { targetUserId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        actor: { select: { id: true, fullName: true } },
      },
    });

    return Response.json({
      items: rows.map((row) => ({
        id: row.id,
        moduleKey: row.moduleKey,
        moduleLabelFa: MODULE_REGISTRY[row.moduleKey].labelFa,
        enabled: row.enabled,
        createdAt: row.createdAt.toISOString(),
        actor: row.actor ? { id: row.actor.id, fullName: row.actor.fullName } : null,
        metadata: row.metadata,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
