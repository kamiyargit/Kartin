"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppModuleKey } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UserDTO } from "@/lib/dto";

type ModuleRow = {
  key: AppModuleKey;
  labelFa: string;
  enabled: boolean;
};

type HistoryItem = {
  id: string;
  moduleLabelFa: string;
  enabled: boolean;
  createdAt: string;
  actor: { fullName: string } | null;
};

export function AdminUserModulesDialog({ user }: { user: UserDTO }) {
  const [open, setOpen] = useState(false);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    fetch(`/api/admin/users/${user.id}/modules`)
      .then((r) => r.json())
      .then((data) => setModules(data.modules ?? []));
    fetch(`/api/admin/users/${user.id}/modules/history`)
      .then((r) => r.json())
      .then((data) => setHistory(data.items ?? []));
  }, [user.id]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/modules`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modules: modules.map((m) => ({ moduleKey: m.key, enabled: m.enabled })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "خطا در ذخیره");
        return;
      }
      setModules(data.modules ?? []);
      toast.success("ماژول‌ها به‌روز شد");
      load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">ماژول‌ها</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>ماژول‌های {user.fullName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {modules.map((m) => (
            <div key={m.key} className="flex items-center justify-between gap-2">
              <Label>{m.labelFa}</Label>
              <Switch
                checked={m.enabled}
                onCheckedChange={(v) =>
                  setModules((prev) =>
                    prev.map((row) => (row.key === m.key ? { ...row, enabled: v } : row)),
                  )
                }
              />
            </div>
          ))}
          <Button onClick={save} disabled={saving} className="w-full">
            {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </Button>
          {history.length > 0 && (
            <div className="border-t pt-3 dark:border-gh-border">
              <p className="mb-2 text-sm font-medium">تاریخچه</p>
              <ul className="max-h-40 space-y-2 overflow-y-auto text-xs text-slate-600 dark:text-gh-fg-muted">
                {history.map((h) => (
                  <li key={h.id}>
                    {h.moduleLabelFa}: {h.enabled ? "فعال" : "غیرفعال"} —{" "}
                    {h.actor?.fullName ?? "سیستم"} —{" "}
                    {new Date(h.createdAt).toLocaleString("fa-IR")}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
