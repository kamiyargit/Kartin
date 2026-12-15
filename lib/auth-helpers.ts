import { auth } from "@/auth";
import { Role } from "@prisma/client";
import type { AppModuleKey } from "@/lib/modules/app-module-key";
import { isAdminRole } from "@/lib/roles";
import { prisma } from "@/lib/prisma";
import { isModuleEnabledForUser } from "@/lib/modules/access";
import { writeAuditLog } from "@/lib/audit";

async function resolveDbUserId(session: {
  user: { id: string; email?: string | null; username?: string };
}) {
  const user = await prisma.user.findFirst({
    where: {
      isActive: true,
      OR: [
        { id: session.user.id },
        ...(session.user.email ? [{ email: session.user.email }] : []),
        ...(session.user.username ? [{ username: session.user.username }] : []),
      ],
    },
    select: { id: true },
  });
  return user?.id ?? null;
}

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHORIZED");
  }

  const dbUserId = await resolveDbUserId(session);
  if (!dbUserId) {
    throw new Error("UNAUTHORIZED");
  }

  session.user.id = dbUserId;
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (!session.user.role || !isAdminRole(session.user.role)) {
    throw new Error("FORBIDDEN");
  }
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { twoFactorEnabled: true, role: true, isSuperAdmin: true },
  });
  if (user && isAdminRole(user.role) && !user.twoFactorEnabled) {
    throw new Error("ADMIN_2FA_REQUIRED");
  }
  return session;
}

export async function requireModule(moduleKey: AppModuleKey) {
  const session = await requireSession();
  const enabled = await isModuleEnabledForUser(session.user.id, moduleKey);
  if (!enabled) {
    await writeAuditLog({
      actorUserId: session.user.id,
      action: "module.access_denied",
      targetType: "module",
      targetId: moduleKey,
      outcome: "failure",
    });
    throw new Error("FORBIDDEN");
  }
  return session;
}

export async function requireAnyModule(moduleKeys: AppModuleKey[]) {
  const session = await requireSession();
  for (const key of moduleKeys) {
    if (await isModuleEnabledForUser(session.user.id, key)) {
      return session;
    }
  }
  await writeAuditLog({
    actorUserId: session.user.id,
    action: "module.access_denied",
    targetType: "module",
    targetId: moduleKeys.join(","),
    outcome: "failure",
  });
  throw new Error("FORBIDDEN");
}

export async function requireSuperAdmin() {
  const session = await requireSession();
  if (session.user.role !== Role.SUPER_ADMIN) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true, role: true },
    });
    if (!user?.isSuperAdmin && user?.role !== Role.SUPER_ADMIN) {
      throw new Error("FORBIDDEN");
    }
  }
  return session;
}

export function jsonError(error: unknown, status = 500) {
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") {
      return Response.json({ error: "لطفاً وارد شوید." }, { status: 401 });
    }
    if (error.message === "FORBIDDEN") {
      return Response.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
    }
    if (error.message === "ADMIN_2FA_REQUIRED") {
      return Response.json(
        { error: "برای عملیات مدیریتی، احراز هویت دو مرحله‌ای را فعال کنید." },
        { status: 403 },
      );
    }
    if (error.message === "NOT_FOUND") {
      return Response.json({ error: "یافت نشد." }, { status: 404 });
    }
  }
  console.error(error);
  return Response.json({ error: "خطای سرور" }, { status });
}
