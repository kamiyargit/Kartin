import type { EmailProvider, EmailSendResult } from "@/lib/email/types";

export type DevEmailEntry = {
  to: string;
  subject: string;
  code: string;
  body: string;
  at: string;
};

const globalStore = globalThis as unknown as { __devEmailLatest?: DevEmailEntry[] };

function pushDevEmail(entry: DevEmailEntry) {
  const list = globalStore.__devEmailLatest ?? [];
  list.unshift(entry);
  globalStore.__devEmailLatest = list.slice(0, 20);
  console.info(`[DevEmail] to=${entry.to} subject=${entry.subject} code=${entry.code || "—"}`);
}

export function getDevEmailLatest(): DevEmailEntry[] {
  return globalStore.__devEmailLatest ?? [];
}

export class DevEmailProvider implements EmailProvider {
  async sendOtp(to: string, code: string): Promise<EmailSendResult> {
    const body = `کد بازیابی کارتین: ${code}\nاین کد تا ۱۵ دقیقه معتبر است.`;
    pushDevEmail({
      to,
      subject: "کد بازیابی کارتین",
      code,
      body,
      at: new Date().toISOString(),
    });
    return { ok: true };
  }

  async sendMessage(to: string, subject: string, text: string): Promise<EmailSendResult> {
    pushDevEmail({ to, subject, code: "", body: text, at: new Date().toISOString() });
    return { ok: true };
  }
}