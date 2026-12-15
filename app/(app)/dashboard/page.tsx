"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { LayoutDashboard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useAppSettings } from "@/components/app-settings-provider";
import { cn } from "@/lib/utils";
import { isAdminRole } from "@/lib/deployment-client";
import {
  adminNavItems,
  dashboardModuleItems,
  filterNavByModules,
  settingsNavItem,
} from "@/lib/nav-config";

export default function DashboardPage() {
  const { data: session } = useSession();
  const { appNameFa, tagline, loading } = useAppSettings();
  const [moduleEnabled, setModuleEnabled] = useState<Record<string, boolean> | null>(null);
  const isAdmin = isAdminRole(session?.user?.role ?? "");

  useEffect(() => {
    fetch("/api/me/modules")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.modules) return;
        const map: Record<string, boolean> = {};
        for (const m of data.modules as { key: string; enabled: boolean }[]) {
          map[m.key] = m.enabled;
        }
        setModuleEnabled(map);
      })
      .catch(() => {});
  }, []);

  const moduleTiles = filterNavByModules(dashboardModuleItems, moduleEnabled);
  const adminTiles = isAdmin ? adminNavItems : [];
  const items = [...moduleTiles, ...adminTiles, settingsNavItem];

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-2 flex items-center gap-2 text-primary-700 dark:text-primary-400">
          <LayoutDashboard className="h-6 w-6" />
          <h1 className="text-xl font-bold sm:text-2xl">
            {loading ? "..." : appNameFa}
          </h1>
        </div>
        <p className="text-sm text-slate-500 dark:text-gh-fg-muted">
          {tagline ?? "سیستم مدیریت هوشمند کسب‌وکار"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link key={item.href} href={item.href}>
            <Card
              className={cn(
                "h-full transition hover:border-primary-400 hover:shadow-md dark:hover:border-primary-600",
                item.adminOnly && "border-dashed",
              )}
            >
              <CardContent className="flex items-start gap-4 p-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400">
                  <item.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{item.label}</p>
                  {item.description ? (
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-gh-fg-muted">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
