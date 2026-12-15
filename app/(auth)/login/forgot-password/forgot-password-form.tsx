"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

type Step = "request" | "reset" | "done";

export default function ForgotPasswordForm() {
  const [step, setStep] = useState<Step>("request");
  const [login, setLogin] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [maskedPhone, setMaskedPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [devSmsHint, setDevSmsHint] = useState<string | null>(null);

  useEffect(() => {
    if (step !== "reset" || process.env.NODE_ENV !== "development") return;
    const id = setInterval(() => {
      fetch("/api/dev/sms/latest")
        .then((r) => r.json())
        .then((data) => {
          const latest = data?.messages?.[0];
          if (latest?.code) {
            setDevSmsHint(`کد تست (سرور dev): ${latest.code}`);
          }
        })
        .catch(() => undefined);
    }, 2000);
    return () => clearInterval(id);
  }, [step]);

  const onRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "خطا در ارسال درخواست.");
        return;
      }
      if (data?.resetToken) {
        setResetToken(data.resetToken);
        setMaskedPhone(data.maskedPhone ?? null);
        setStep("reset");
      } else {
        setStep("done");
      }
    } finally {
      setLoading(false);
    }
  };

  const onResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("رمز عبور و تکرار آن یکسان نیست.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetToken, code, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "بازیابی رمز عبور ناموفق بود.");
        return;
      }
      setStep("done");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-white to-slate-100 p-4 dark:from-gh-canvas dark:via-gh-canvas-subtle dark:to-gh-canvas">
      <div className="absolute start-4 top-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-md border-0 shadow-xl dark:border dark:border-gh-border">
        <CardHeader className="text-center">
          <CardTitle className="text-xl text-primary-800 dark:text-primary-400">بازیابی رمز عبور</CardTitle>
          <p className="text-sm text-slate-500 dark:text-gh-fg-muted">
            {step === "request" && "ایمیل یا نام کاربری خود را وارد کنید"}
            {step === "reset" && "کد پیامک و رمز عبور جدید را وارد کنید"}
            {step === "done" && "عملیات انجام شد"}
          </p>
        </CardHeader>
        <CardContent>
          {step === "request" && (
            <form onSubmit={onRequestSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login">ایمیل یا نام کاربری</Label>
                <Input
                  id="login"
                  dir="rtl"
                  className="text-end"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-gh-danger">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "در حال ارسال..." : "ارسال کد بازیابی"}
              </Button>
              <Button type="button" variant="ghost" className="w-full" asChild>
                <Link href="/login">بازگشت به ورود</Link>
              </Button>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={onResetSubmit} className="space-y-4">
              {maskedPhone ? (
                <p className="text-center text-sm text-slate-600 dark:text-gh-fg-muted">
                  کد به شماره {maskedPhone} ارسال شد.
                </p>
              ) : null}
              {devSmsHint ? (
                <p className="rounded-lg bg-amber-50 p-2 text-center text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  {devSmsHint}
                </p>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="code">کد ۶ رقمی پیامک</Label>
                <Input
                  id="code"
                  dir="ltr"
                  className="text-center text-lg tracking-[0.35em]"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">رمز عبور جدید</Label>
                <PasswordInput
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">تکرار رمز عبور جدید</Label>
                <PasswordInput
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-gh-danger">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading || code.length !== 6}>
                {loading ? "در حال ذخیره..." : "تغییر رمز عبور"}
              </Button>
              <Button type="button" variant="ghost" className="w-full" asChild>
                <Link href="/login">بازگشت به ورود</Link>
              </Button>
            </form>
          )}

          {step === "done" && (
            <div className="space-y-4 text-center text-sm text-slate-600 dark:text-gh-fg-muted">
              <p>
                {resetToken
                  ? "رمز عبور شما به‌روزرسانی شد. اکنون می‌توانید وارد شوید."
                  : "اگر حسابی با این مشخصات و شماره موبایل ثبت‌شده وجود داشته باشد، پیامک ارسال شده است."}
              </p>
              <Button className="w-full" asChild>
                <Link href="/login">ورود</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}