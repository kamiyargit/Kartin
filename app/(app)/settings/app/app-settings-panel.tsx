"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppSettingsDTO } from "@/lib/dto";
import { currentJalaliMonth, jalaliYearOptions } from "@/lib/dates";

const MIN_JALALI_YEAR_SELECT = 1350;

function formatJalaliYear(year: number): string {
  return year.toLocaleString("fa-IR", { useGrouping: false });
}
import { ColorPickerField } from "@/components/color-picker";
import { ImageAssetField } from "@/components/image-asset-field";
import { useAppSettings } from "@/components/app-settings-provider";
import { useSession } from "next-auth/react";
import { isAdminRole } from "@/lib/deployment-client";

export default function AppSettingsPanel() {
  const { data: session } = useSession();
  const isAdmin = isAdminRole(session?.user?.role ?? "");
  const { refresh } = useAppSettings();
  const [settings, setSettings] = useState<AppSettingsDTO | null>(null);
  const [minJalaliYear, setMinJalaliYear] = useState("");
  const [twoFactorPolicy, setTwoFactorPolicy] = useState<"OPTIONAL" | "MANDATORY">("OPTIONAL");
  const [appName, setAppName] = useState("");
  const [appNameShort, setAppNameShort] = useState("");
  const [appNameFa, setAppNameFa] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [themeColor, setThemeColor] = useState("#534AB7");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data: AppSettingsDTO) => {
        setSettings(data);
        setMinJalaliYear(String(data.minJalaliYear));
        setTwoFactorPolicy(data.twoFactorPolicy);
        setAppName(data.appName);
        setAppNameShort(data.appNameShort);
        setAppNameFa(data.appNameFa);
        setTagline(data.tagline ?? "");
        setLogoUrl(data.logoUrl ?? "");
        setIconUrl(data.iconUrl ?? "");
        setThemeColor(data.themeColor);
      });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minJalaliYear: Number(minJalaliYear),
          twoFactorPolicy,
          appName,
          appNameShort,
          appNameFa,
          tagline: tagline || null,
          logoUrl: logoUrl || null,
          iconUrl: iconUrl || null,
          themeColor,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "خطا در ذخیره تنظیمات");
        return;
      }
      setSettings(data);
      await refresh();
      toast.success("تنظیمات ذخیره شد.");
    } finally {
      setSaving(false);
    }
  };

  const currentJalaliYear = currentJalaliMonth().year;
  const minJalaliYearOptions = useMemo(() => {
    const years = jalaliYearOptions(MIN_JALALI_YEAR_SELECT, currentJalaliYear).reverse();
    const selected = Number(minJalaliYear);
    if (Number.isInteger(selected) && selected > 0 && !years.includes(selected)) {
      return [selected, ...years].sort((a, b) => b - a);
    }
    return years;
  }, [currentJalaliYear, minJalaliYear]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">برندینگ و نام برنامه</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="appNameFa">نام فارسی</Label>
            <Input id="appNameFa" value={appNameFa} onChange={(e) => setAppNameFa(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="appName">نام انگلیسی</Label>
            <Input id="appName" value={appName} onChange={(e) => setAppName(e.target.value)} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="appNameShort">نام کوتاه (PWA)</Label>
            <Input id="appNameShort" value={appNameShort} onChange={(e) => setAppNameShort(e.target.value)} dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagline">توضیح کوتاه</Label>
            <Input id="tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:col-span-2 md:grid-cols-2">
            <ImageAssetField
              className="min-w-0"
              label="لوگو"
              description="PNG، WebP، JPG یا SVG — نوار کناری و ورود."
              kind="logo"
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
              value={logoUrl}
              onChange={setLogoUrl}
              onUploaded={refresh}
            />
            <ImageAssetField
              className="min-w-0"
              label="آیکون برنامه"
              description="PNG یا WebP (۵۱۲×۵۱۲) — PWA و مرورگر."
              kind="icon"
              accept="image/png,image/jpeg,image/webp,image/gif"
              value={iconUrl}
              onChange={setIconUrl}
              onUploaded={refresh}
            />
          </div>
          <ColorPickerField
            className="sm:col-span-2"
            label="رنگ تم"
            description="رنگ نوار مرورگر، PWA و المان‌های برند در برنامه."
            value={themeColor}
            onChange={setThemeColor}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">تقویم و فیلترها</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-xs space-y-2">
            <Label htmlFor="minJalaliYear">حداقل سال شمسی (شروع از)</Label>
            <Select
              value={minJalaliYear}
              onValueChange={setMinJalaliYear}
              disabled={!minJalaliYear}
            >
              <SelectTrigger id="minJalaliYear" className="tabular-nums" dir="ltr">
                <SelectValue placeholder="انتخاب سال" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {minJalaliYearOptions.map((year) => (
                  <SelectItem key={year} value={String(year)} className="tabular-nums" dir="ltr">
                    {formatJalaliYear(year)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-slate-500 dark:text-gh-fg-muted">
              از {formatJalaliYear(MIN_JALALI_YEAR_SELECT)} تا {formatJalaliYear(currentJalaliYear)}.
            </p>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">امنیت</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label>احراز هویت دو مرحله‌ای الزامی</Label>
                <p className="text-sm text-slate-500 dark:text-gh-fg-muted">
                  در حالت الزامی، کاربران پس از ورود باید ۲FA را فعال کنند و نمی‌توانند آن را غیرفعال کنند.
                </p>
              </div>
              <Switch
                checked={twoFactorPolicy === "MANDATORY"}
                onCheckedChange={(v) => setTwoFactorPolicy(v ? "MANDATORY" : "OPTIONAL")}
              />
            </div>
            <div className="max-w-xs space-y-2">
              <Label>سیاست فعلی</Label>
              <Select value={twoFactorPolicy} onValueChange={(v) => setTwoFactorPolicy(v as "OPTIONAL" | "MANDATORY")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OPTIONAL">اختیاری</SelectItem>
                  <SelectItem value="MANDATORY">الزامی</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {settings && (
        <p className="text-xs text-slate-400 dark:text-gh-fg-muted">
          آخرین بروزرسانی: {new Date(settings.updatedAt).toLocaleString("fa-IR")}
        </p>
      )}

      <Button onClick={save} disabled={saving || !minJalaliYear.trim()}>
        {saving ? "در حال ذخیره…" : "ذخیره تنظیمات"}
      </Button>
    </div>
  );
}
