import { verifyUserCredentials } from "@/lib/credentials-auth";
import { createPendingToken } from "@/lib/two-factor-tokens";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`prelogin:${ip}`, 20, 15 * 60 * 1000);
  if (!limit.ok) {
    return Response.json(
      { error: "تعداد تلاش‌ها زیاد است. لطفاً بعداً دوباره تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json();
  const login = typeof body.login === "string" ? body.login.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!login || !password) {
    return Response.json({ error: "نام کاربری و رمز عبور الزامی است." }, { status: 400 });
  }

  const user = await verifyUserCredentials(login, password);
  if (!user) {
    await writeAuditLog({
      action: "auth.prelogin_failed",
      outcome: "failure",
      metadata: { login: login.slice(0, 3) + "***" },
    });
    return Response.json({ error: "نام کاربری یا رمز عبور اشتباه است." }, { status: 401 });
  }

  if (!user.twoFactorEnabled || !user.twoFactorSecret) {
    return Response.json({ requires2fa: false });
  }

  return Response.json({
    requires2fa: true,
    pendingToken: createPendingToken(user.id),
  });
}
