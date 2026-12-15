"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ColorPicker } from "@/components/color-picker";
import { isAdminRole } from "@/lib/deployment-client";
import { defaultColumnColor, normalizeColumnColors } from "@/lib/task-board-columns";
import { DEFAULT_BOARD_COLUMNS } from "@/lib/task-mapper";

const DEFAULT_LABELS: Record<string, string> = {
  todo: "انجام نشده",
  in_progress: "در حال انجام",
  review: "بررسی",
  done: "انجام شده",
};

export default function TaskBoardSettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [boardName, setBoardName] = useState("Default Board");
  const [columns, setColumns] = useState<string[]>([...DEFAULT_BOARD_COLUMNS]);
  const [labels, setLabels] = useState<Record<string, string>>({ ...DEFAULT_LABELS });
  const [columnColors, setColumnColors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === "loading") return;
    if (!isAdminRole(session?.user?.role ?? "")) {
      router.replace("/settings/security");
      return;
    }

    fetch("/api/task-boards")
      .then((r) => r.json())
      .then((data) => {
        const cols: string[] = data.columns ?? [...DEFAULT_BOARD_COLUMNS];
        setBoardName(data.name ?? "Default Board");
        setColumns(cols);
        setLabels((prev) => {
          const next = { ...DEFAULT_LABELS, ...prev, ...(data.columnLabels ?? {}) };
          for (const col of cols) {
            if (!next[col]) next[col] = col.replace(/_/g, " ");
          }
          return next;
        });
        setColumnColors(normalizeColumnColors(data.columnColors, cols));
      })
      .finally(() => setLoading(false));
  }, [session, status, router]);

  const updateColumn = (index: number, value: string) => {
    const trimmed = value.trim();
    setColumns((prev) => {
      const oldKey = prev[index];
      if (oldKey === trimmed) return prev;
      const next = prev.map((col, i) => (i === index ? trimmed : col));
      if (oldKey && oldKey !== trimmed) {
        setLabels((labelState) => {
          const { [oldKey]: label, ...rest } = labelState;
          return { ...rest, [trimmed]: label ?? trimmed.replace(/_/g, " ") };
        });
        setColumnColors((colorState) => {
          const { [oldKey]: color, ...rest } = colorState;
          return {
            ...rest,
            [trimmed]: color ?? defaultColumnColor(trimmed, index),
          };
        });
      }
      return next;
    });
  };

  const updateLabel = (key: string, value: string) => {
    setLabels((prev) => ({ ...prev, [key]: value }));
  };

  const updateColumnColor = (key: string, color: string) => {
    setColumnColors((prev) => ({ ...prev, [key]: color }));
  };

  const addColumn = () => {
    if (columns.length >= 8) return;
    const key = `column_${columns.length + 1}`;
    const index = columns.length;
    setColumns((prev) => [...prev, key]);
    setLabels((prev) => ({ ...prev, [key]: `ستون ${columns.length + 1}` }));
    setColumnColors((prev) => ({ ...prev, [key]: defaultColumnColor(key, index) }));
  };

  const removeColumn = (index: number) => {
    if (columns.length <= 2) {
      toast.error("حداقل دو ستون لازم است.");
      return;
    }
    const key = columns[index];
    setColumns((prev) => prev.filter((_, i) => i !== index));
    if (key) {
      setLabels((prev) => {
        const { [key]: _, ...rest } = prev;
        return rest;
      });
      setColumnColors((prev) => {
        const { [key]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const columnLabelsPayload = Object.fromEntries(
        columns.map((col) => [col, labels[col]?.trim() || col.replace(/_/g, " ")]),
      );
      const columnColorsPayload = normalizeColumnColors(columnColors, columns);
      const res = await fetch("/api/task-boards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: boardName,
          columns,
          columnLabels: columnLabelsPayload,
          columnColors: columnColorsPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "ذخیره ناموفق بود");
        return;
      }
      setColumnColors(normalizeColumnColors(data.columnColors, columns));
      toast.success("تنظیمات برد ذخیره شد.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">در حال بارگذاری...</p>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">تنظیمات برد وظایف</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="board-name">نام برد</Label>
          <Input id="board-name" value={boardName} onChange={(e) => setBoardName(e.target.value)} />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>ستون‌های کانبان</Label>
            <Button type="button" variant="outline" size="sm" onClick={addColumn} disabled={columns.length >= 8}>
              <Plus className="h-4 w-4" />
              افزودن ستون
            </Button>
          </div>
          <p className="text-xs text-slate-500 dark:text-gh-fg-muted">
            شناسه ستون باید انگلیسی باشد (مثلاً <code dir="ltr">in_progress</code>). برچسب و رنگ فقط برای نمایش در برد
            کانبان است.
          </p>
          {columns.map((col, index) => (
            <div
              key={`${col}-${index}`}
              className="grid gap-3 rounded-lg border border-slate-200 p-3 dark:border-gh-border sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
            >
              <div className="space-y-1">
                <Label className="text-xs">شناسه</Label>
                <Input value={col} dir="ltr" onChange={(e) => updateColumn(index, e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">برچسب نمایشی</Label>
                <Input value={labels[col] ?? col} onChange={(e) => updateLabel(col, e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">رنگ ستون</Label>
                <ColorPicker
                  value={columnColors[col] ?? defaultColumnColor(col, index)}
                  onChange={(color) => updateColumnColor(col, color)}
                />
              </div>
              <div className="flex justify-end sm:justify-start">
                <Button type="button" variant="outline" size="icon" onClick={() => removeColumn(index)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <Button onClick={save} disabled={saving}>
          {saving ? "در حال ذخیره..." : "ذخیره تنظیمات برد"}
        </Button>
      </CardContent>
    </Card>
  );
}
