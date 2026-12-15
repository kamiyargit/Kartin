import { createHash, createHmac, randomInt, timingSafeEqual } from "crypto";

const RESET_TTL_SEC = 15 * 60;

export type PasswordResetPayload = {
  purpose: "password-reset";
  sub: string;
  codeHash: string;
  exp: number;
};

function authSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters");
  }
  return secret;
}

function hashOtp(code: string): string {
  return createHmac("sha256", authSecret()).update(code).digest("base64url");
}

function signPayload(payload: Omit<PasswordResetPayload, "exp">, ttlSec: number): string {
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + ttlSec,
    }),
  ).toString("base64url");
  const sig = createHmac("sha256", authSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPasswordResetToken(token: string): PasswordResetPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;

  const expected = createHmac("sha256", authSecret()).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PasswordResetPayload;
  if (payload.purpose !== "password-reset") return null;
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

export function createPasswordResetChallenge(userId: string): { resetToken: string; code: string } {
  const code = String(randomInt(100_000, 1_000_000));
  const resetToken = signPayload(
    {
      purpose: "password-reset",
      sub: userId,
      codeHash: hashOtp(code),
    },
    RESET_TTL_SEC,
  );
  return { resetToken, code };
}

export function verifyPasswordResetCode(payload: PasswordResetPayload, code: string): boolean {
  const normalized = code.replace(/\D/g, "");
  if (normalized.length !== 6) return false;
  const expected = Buffer.from(payload.codeHash);
  const actual = Buffer.from(hashOtp(normalized));
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

/** Constant-time free token fingerprint for audit logs (no secrets). */
export function resetTokenFingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 12);
}