"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { formatExpenseMoney } from "@/lib/currency";
import dayjs from "dayjs";

type SummaryPayload = {
  current: {
    revenueActual: string;
    expensesActual: string;
    netProfit: string;
    receivablesOutstanding: string;
    payablesOutstanding: string;
    revenueDataQuality: string;
  };
  comparison: {
    revenueDelta: string;
    expensesDelta: string;
    netProfitDelta: string;
  };
  accountingNote: string;
};

export default function FinancialReportsPage() {
  const [startDate, setStartDate] = useState(() => dayjs().startOf("month").format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(() => dayjs().format("YYYY-MM-DD"));
  const [data, setData] = useState<SummaryPayload | null>(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ startDate, endDate, currency: "TOMAN" });
    fetch(`/api/financial/reports/summary?${params}`)
      .then((r) => r.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">گزارش مالی</h1>
        <p className="text-sm text-slate-600 dark:text-gh-fg-muted">
          خلاصه درآمد، هزینه و مطالبات بر اساس داده‌های ثبت‌شده
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بازه زمانی</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="space-y-1">
            <Label>از</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>تا</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <Button onClick={load} disabled={loading}>{loading ? "..." : "اعمال"}</Button>
        </CardContent>
      </Card>

      {data && (
        <>
          <p className="text-xs text-slate-500">{data.accountingNote}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard title="درآمد (واقعی)" amount={data.current.revenueActual} delta={data.comparison.revenueDelta} />
            <MetricCard title="هزینه" amount={data.current.expensesActual} delta={data.comparison.expensesDelta} />
            <MetricCard title="سود خالص" amount={data.current.netProfit} delta={data.comparison.netProfitDelta} />
            <MetricCard title="مطالبات (معوق)" amount={data.current.receivablesOutstanding} />
            <MetricCard title="بدهی به تامین‌کنندگان" amount={data.current.payablesOutstanding} />
          </div>
          {data.current.revenueDataQuality === "insufficient" && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              برخی رکوردهای درآمد جزئی بدون مبلغ دریافتی هستند؛ درآمد واقعی ممکن است کامل نباشد.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({
  title,
  amount,
  delta,
}: {
  title: string;
  amount: string;
  delta?: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xl font-bold">{formatExpenseMoney(amount, "TOMAN")}</p>
        {delta !== undefined && (
          <p className="mt-1 text-xs text-slate-500">
            تغییر نسبت به دوره قبل: {formatExpenseMoney(delta, "TOMAN")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
