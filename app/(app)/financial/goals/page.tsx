"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatExpenseMoney } from "@/lib/currency";
import type { GoalProgress } from "@/lib/financial/goal-progress";
import type { FinancialGoalDTO } from "@/lib/financial/goal-mapper";

type GoalListItem = { goal: FinancialGoalDTO; progress: GoalProgress };

const typeLabels: Record<string, string> = {
  REVENUE: "درآمد",
  NET_PROFIT: "سود خالص",
  SAVINGS: "پس‌انداز",
  OTHER: "سایر",
};

const statusLabels: Record<string, string> = {
  ahead: "جلوتر از برنامه",
  on_track: "طبق برنامه",
  behind: "عقب‌تر از برنامه",
};

export default function FinancialGoalsPage() {
  const [items, setItems] = useState<GoalListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/financial/goals?page=1&pageSize=50")
      .then((r) => r.json())
      .then((data) => {
        setItems(data.items ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">اهداف مالی</h1>
          <p className="text-sm text-slate-600 dark:text-gh-fg-muted">
            پیشرفت واقعی از داده‌های ثبت‌شده محاسبه می‌شود.
          </p>
        </div>
        <Button asChild>
          <Link href="/financial/goals/new">
            <PlusCircle className="h-4 w-4" />
            هدف جدید
          </Link>
        </Button>
      </div>

      {loading && <p className="text-sm text-slate-500">در حال بارگذاری...</p>}

      {!loading && items.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-slate-600 dark:text-gh-fg-muted">
            هنوز هدفی ثبت نشده است.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {items.map(({ goal, progress }) => (
          <Card key={goal.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{goal.title}</CardTitle>
              <p className="text-sm text-slate-500">
                {typeLabels[goal.type] ?? goal.type} · {goal.startDateJalali} تا {goal.endDateJalali}
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>پیشرفت واقعی</span>
                <span className="font-semibold">{progress.percent.toFixed(1)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-gh-neutral">
                <div
                  className="h-full bg-primary-600 dark:bg-primary-500"
                  style={{ width: `${Math.min(100, progress.percent)}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-slate-500">مبلغ واقعی</p>
                  <p className="font-medium">
                    {formatExpenseMoney(progress.actualAmount, goal.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">هدف</p>
                  <p className="font-medium">
                    {formatExpenseMoney(progress.targetAmount, goal.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">پیشرفت مورد انتظار</p>
                  <p>{progress.expectedPercent.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-slate-500">وضعیت</p>
                  <p>{statusLabels[progress.scheduleStatus] ?? progress.scheduleStatus}</p>
                </div>
              </div>
              {progress.dataQualityMessage && (
                <p className="text-xs text-amber-700 dark:text-amber-400">{progress.dataQualityMessage}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
