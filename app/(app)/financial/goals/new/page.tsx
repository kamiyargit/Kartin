"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { JalaliDatePicker } from "@/components/dual-date-picker";
import { toGregorianString } from "@/lib/dates";
import { cn } from "@/lib/utils";

const periodOptions = [
  { value: "THREE_MONTHS", label: "۳ ماه" },
  { value: "SIX_MONTHS", label: "۶ ماه" },
  { value: "ONE_YEAR", label: "۱ سال" },
  { value: "TWO_YEARS", label: "۲ سال" },
  { value: "THREE_YEARS", label: "۳ سال" },
  { value: "CUSTOM", label: "سفارشی" },
];

export default function NewFinancialGoalPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [type, setType] = useState("REVENUE");
  const [targetAmount, setTargetAmount] = useState("");
  const [periodPreset, setPeriodPreset] = useState("SIX_MONTHS");
  const [startDate, setStartDate] = useState<Date | null>(new Date());
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const isCustomPeriod = periodPreset === "CUSTOM";

  const save = async () => {
    if (!startDate) return;
    if (isCustomPeriod && !endDate) {
      toast.error("تاریخ پایان را انتخاب کنید.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/financial/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type,
          targetAmount,
          periodPreset,
          startDate: toGregorianString(startDate),
          endDate: isCustomPeriod && endDate ? toGregorianString(endDate) : undefined,
          description: description || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "خطا در ثبت هدف");
        return;
      }
      toast.success("هدف ثبت شد");
      router.push("/financial/goals");
    } finally {
      setSaving(false);
    }
  };

  const canSave =
    Boolean(title && targetAmount && startDate && (!isCustomPeriod || endDate));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">هدف مالی جدید</h1>
        <Button variant="outline" asChild>
          <Link href="/financial/goals">انصراف</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">اطلاعات هدف</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label>عنوان *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>نوع</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="REVENUE">درآمد</SelectItem>
                  <SelectItem value="NET_PROFIT">سود خالص</SelectItem>
                  <SelectItem value="SAVINGS">پس‌انداز (درآمد منهای هزینه)</SelectItem>
                  <SelectItem value="OTHER">سایر</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>بازه</Label>
              <Select value={periodPreset} onValueChange={setPeriodPreset}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {periodOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>مبلغ هدف (تومان) *</Label>
            <Input
              type="number"
              min="1"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
            />
          </div>
          <div
            className={cn(
              "grid gap-4",
              isCustomPeriod ? "sm:grid-cols-2" : "sm:grid-cols-1",
            )}
          >
            <div className="space-y-1">
              <Label>تاریخ شروع *</Label>
              <JalaliDatePicker value={startDate} onChange={setStartDate} />
            </div>
            {isCustomPeriod && (
              <div className="space-y-1">
                <Label>تاریخ پایان *</Label>
                <JalaliDatePicker
                  value={endDate}
                  onChange={setEndDate}
                  minDate={startDate ?? undefined}
                />
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label>توضیحات (اختیاری)</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <Button className="w-full" onClick={save} disabled={saving || !canSave}>
            {saving ? "در حال ذخیره..." : "ثبت هدف"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
