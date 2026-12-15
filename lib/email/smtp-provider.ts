import nodemailer, { type Transporter } from "nodemailer";
import type { EmailProvider, EmailSendResult } from "@/lib/email/types";

export class SmtpEmailProvider implements EmailProvider {
  private transporter: Transporter;
  private from: string;

  constructor() {
    const host = process.env.SMTP_HOST ?? "localhost";
    const port = Number(process.env.SMTP_PORT ?? "1025");
    const secure = process.env.SMTP_SECURE === "true";
    this.from = process.env.SMTP_FROM ?? "kartin@localhost";
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });
  }

  private async send(to: string, subject: string, text: string): Promise<EmailSendResult> {
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, text });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Email send failed" };
    }
  }

  async sendOtp(to: string, code: string): Promise<EmailSendResult> {
    return this.send(
      to,
      "کد بازیابی کارتین",
      `کد بازیابی کارتین: ${code}\nاین کد تا ۱۵ دقیقه معتبر است.`,
    );
  }

  async sendMessage(to: string, subject: string, text: string): Promise<EmailSendResult> {
    return this.send(to, subject, text);
  }
}