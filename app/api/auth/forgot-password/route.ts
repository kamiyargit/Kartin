import { findUserByLogin } from "@/lib/credentials-auth";
import { createPasswordResetChallenge } from "@/lib/password-reset-token";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rate-limit";
import { getEmailProvider } from "@/lib/email";
import { getSmsProvider } from "@/lib/sms";
import { writeAuditLog } from "@/lib/audit";

const GENERIC_OK = {
  ok: true,
  message:
    "اگر حسابی با این مشخصات وجود داشته باشد، کد بازیابی به موبایل یا ایمیل ثبت‌شده ارسال می‌شود.",
};

export async function POST(req: Request) {
  const ip = clientIpFromRequest(req);
  const limit = checkRateLimit(`forgot-password:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.ok) {
    return Response.json(
      { error: "تعداد تلاش‌ها زیاد است. لطفاً بعداً دوباره تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => ({}));
  const login = typeof body.login === "string" ? body.login.trim() : "";

  if (!login) {
    return Response.json({ error: "ایمیل یا نام کاربری الزامی است." }, { status: 400 });
  }

  const user = await findUserByLogin(login);
  if (!user) {
    await writeAuditLog({
      action: "auth.forgot_password_unknown",
      outcome: "success",
      metadata: {},
    });
    return Response.json(GENERIC_OK);
  }

  const phone = user.phone?.trim();
  const email = user.email?.trim();
  const { resetToken, code } = createPasswordResetChallenge(user.id);

  if (phone) {
    const sent = await getSmsProvider().sendOtp(phone, code);
    if (!sent.ok) {
      return Response.json({ error: "ارسال پیامک ناموفق بود. بعداً دوباره تلاش کنید." }, { status: 503 });
    }
    await writeAuditLog({
      action: "auth.forgot_password_sent_sms",
      outcome: "success",
      actorUserId: user.id,
    });
    return Response.json({
      ...GENERIC_OK,
      resetToken,
      channel: "sms",
      maskedPhone: phone.length >= 4 ? `***${phone.slice(-4)}` : "****",
    });
  }

  if (email) {
    const sent = await getEmailProvider().sendOtp(email, code);
    if (!sent.ok) {
      return Response.json({ error: "ارسال ایمیل ناموفق بود. بعداً دوباره تلاش کنید." }, { status: 503 });
    }
    await writeAuditLog({
      action: "auth.forgot_password_sent_email",
      outcome: "success",
      actorUserId: user.id,
    });
    return Response.json({
      ...GENERIC_OK,
      resetToken,
      channel: "email",
      maskedEmail: email.replace(/^(.{2})(.*)(@.*)$/, "$1***$3"),
    });
  }

  return Response.json(GENERIC_OK);
}