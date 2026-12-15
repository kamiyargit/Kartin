"use client";

import { useEffect, useState } from "react";

type DevOtpState = {
  sms?: { phone: string; code: string; message: string; at: string };
  email?: { to: string; code: string; subject: string; at: string };
};

export function DevOtpPanel() {
  const [data, setData] = useState<DevOtpState | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const load = () => {
      fetch("/api/dev/otp/latest")
        .then((r) => r.json())
        .then((json) => setData(json))
        .catch(() => setData(null));
    };

    load();
    const id = setInterval(load, 2500);
    return () => clearInterval(id);
  }, []);

  if (process.env.NODE_ENV !== "development" || (!data?.sms && !data?.email)) {
    return null;
  }

  return (
    <div className="mt-4 w-full max-w-md rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
      <p className="mb-2 font-semibold">حالت توسعه — آخرین OTP</p>
      {data.sms?.code ? (
        <p dir="ltr" className="font-mono">
          SMS {data.sms.phone}: <span className="font-bold">{data.sms.code}</span>
        </p>
      ) : null}
      {data.email?.code ? (
        <p dir="ltr" className="mt-1 font-mono">
          Email {data.email.to}: <span className="font-bold">{data.email.code}</span>
        </p>
      ) : null}
      <p className="mt-2 text-[11px] opacity-80">
        Mailpit UI:{" "}
        <a className="underline" href="http://localhost:8025" target="_blank" rel="noreferrer">
          localhost:8025
        </a>
      </p>
    </div>
  );
}