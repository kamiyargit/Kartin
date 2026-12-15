import type { PrismaClient } from "@prisma/client";
import type { AppModuleKey } from "@/lib/modules/app-module-key";
import { prisma } from "@/lib/prisma";
import { ALL_MODULE_KEYS } from "@/lib/modules/registry";

const defaultEnabled = true;

type ModuleAccessDb = Pick<PrismaClient, "userModuleAccess">;

export async function ensureDefaultModuleAccessForUser(
  userId: string,
  updatedByUserId?: string,
  db: ModuleAccessDb = prisma,
) {
  for (const moduleKey of ALL_MODULE_KEYS) {
    await db.userModuleAccess.upsert({
      where: { userId_moduleKey: { userId, moduleKey } },
      update: {},
      create: {
        userId,
        moduleKey,
        enabled: defaultEnabled,
        updatedByUserId: updatedByUserId ?? null,
      },
    });
  }
}

export async function backfillAllUserModuleAccess() {
  const users = await prisma.user.findMany({ select: { id: true } });
  for (const { id } of users) {
    await ensureDefaultModuleAccessForUser(id);
  }
}

export async function isModuleEnabledForUser(userId: string, moduleKey: AppModuleKey): Promise<boolean> {
  const row = await prisma.userModuleAccess.findUnique({
    where: { userId_moduleKey: { userId, moduleKey } },
    select: { enabled: true },
  });
  if (!row) return defaultEnabled;
  return row.enabled;
}

export async function getEnabledModulesForUser(userId: string): Promise<Record<AppModuleKey, boolean>> {
  const rows = await prisma.userModuleAccess.findMany({
    where: { userId },
    select: { moduleKey: true, enabled: true },
  });
  const map = new Map(rows.map((r) => [r.moduleKey, r.enabled]));
  const result = {} as Record<AppModuleKey, boolean>;
  for (const key of ALL_MODULE_KEYS) {
    result[key] = map.get(key) ?? defaultEnabled;
  }
  return result;
}
