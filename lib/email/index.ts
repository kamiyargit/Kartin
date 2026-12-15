import { DevEmailProvider } from "@/lib/email/dev-provider";
import { SmtpEmailProvider } from "@/lib/email/smtp-provider";
import type { EmailProvider } from "@/lib/email/types";

export function getEmailProvider(): EmailProvider {
  const provider = process.env.EMAIL_PROVIDER ?? "dev";
  if (provider === "smtp" || provider === "mailpit") {
    return new SmtpEmailProvider();
  }
  return new DevEmailProvider();
}

export { getDevEmailLatest } from "@/lib/email/dev-provider";