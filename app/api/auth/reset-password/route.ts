import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  resetTokenFingerprint,
  verifyPasswordResetCode,
  verifyPasswordResetToken,
} from "@/lib/password-reset-token";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`reset-password:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.ok) {
    return Response.json(
      { error: "تعداد تلاش‌ها زیاد است. لطفاً بعداً دوباره تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => ({}));
  const resetToken = typeof body.resetToken === "string" ? body.resetToken : "";
  const code = typeof body.code === "string" ? body.code : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!resetToken || !code || !password) {
    return Response.json({ error: "تمام فیلدها الزامی است." }, { status: 400 });
  }

  if (password.length < 8) {
    return Response.json({ error: "رمز عبور باید حداقل ۸ کاراکتر باشد." }, { status: 400 });
  }

  const payload = verifyPasswordResetToken(resetToken);
  if (!payload || !verifyPasswordResetCode(payload, code)) {
    await writeAuditLog({
      action: "auth.reset_password_failed",
      outcome: "failure",
      metadata: { token: resetTokenFingerprint(resetToken) },
    });
    return Response.json({ error: "کد یا لینک بازیابی نامعتبر یا منقضی شده است." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.update({
    where: { id: payload.sub },
    data: { passwordHash },
  });

  await writeAuditLog({
    action: "auth.reset_password_success",
    outcome: "success",
    actorUserId: payload.sub,
  });

  return Response.json({ ok: true, message: "رمز عبور با موفقیت به‌روزرسانی شد." });
}