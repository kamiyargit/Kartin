export type EmailSendResult = { ok: true } | { ok: false; error: string };

export interface EmailProvider {
  sendOtp(to: string, code: string): Promise<EmailSendResult>;
  sendMessage(to: string, subject: string, text: string): Promise<EmailSendResult>;
}