import { getDevEmailLatest } from "@/lib/email";
import { getDevSmsLatest } from "@/lib/sms";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Not available" }, { status: 404 });
  }

  const sms = getDevSmsLatest()[0];
  const email = getDevEmailLatest()[0];

  return Response.json({
    sms: sms?.code ? sms : undefined,
    email: email?.code
      ? { to: email.to, code: email.code, subject: email.subject, at: email.at }
      : undefined,
  });
}