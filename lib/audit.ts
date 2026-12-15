import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditInput = {
  actorUserId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  outcome: "success" | "failure";
  metadata?: Record<string, unknown> | null;
};

export async function writeAuditLog(input: AuditInput) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        outcome: input.outcome,
        metadata:
          input.metadata != null
            ? (input.metadata as Prisma.InputJsonValue)
            : undefined,
      },
    });
  } catch (err) {
    console.error("audit log write failed", err);
  }
}
