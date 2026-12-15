import { AppModuleKey } from "@prisma/client";
import { requireAdmin, jsonError } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { ALL_MODULE_KEYS, MODULE_REGISTRY } from "@/lib/modules/registry";
import { getEnabledModulesForUser } from "@/lib/modules/access";
import { patchUserModulesSchema } from "@/lib/validation/modules";
import { writeAuditLog } from "@/lib/audit";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!user) {
      return Response.json({ error: "یافت نشد." }, { status: 404 });
    }
    const enabled = await getEnabledModulesForUser(id);
    return Response.json({
      userId: id,
      modules: ALL_MODULE_KEYS.map((key) => ({
        key,
        labelFa: MODULE_REGISTRY[key].labelFa,
        enabled: enabled[key],
      })),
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
    const session = await requireAdmin();
    const { id: targetUserId } = await params;
    const body = await req.json();
    const parsed = patchUserModulesSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "داده نامعتبر است." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
    if (!target) {
      return Response.json({ error: "یافت نشد." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      for (const item of parsed.data.modules) {
        const before = await tx.userModuleAccess.findUnique({
          where: { userId_moduleKey: { userId: targetUserId, moduleKey: item.moduleKey } },
        });
        const prevEnabled = before?.enabled ?? true;
        if (prevEnabled === item.enabled) continue;

        await tx.userModuleAccess.upsert({
          where: { userId_moduleKey: { userId: targetUserId, moduleKey: item.moduleKey } },
          update: { enabled: item.enabled, updatedByUserId: session.user.id },
          create: {
            userId: targetUserId,
            moduleKey: item.moduleKey,
            enabled: item.enabled,
            updatedByUserId: session.user.id,
          },
        });

        await tx.moduleAccessChange.create({
          data: {
            actorUserId: session.user.id,
            targetUserId,
            moduleKey: item.moduleKey,
            enabled: item.enabled,
            metadata: { previous: prevEnabled },
          },
        });
      }
    });

    await writeAuditLog({
      actorUserId: session.user.id,
      action: "module.access_updated",
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      metadata: { modules: parsed.data.modules },
    });

    const enabled = await getEnabledModulesForUser(targetUserId);
    return Response.json({
      userId: targetUserId,
      modules: ALL_MODULE_KEYS.map((key) => ({
        key,
        labelFa: MODULE_REGISTRY[key].labelFa,
        enabled: enabled[key],
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
