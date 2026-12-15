import type { ComponentType } from "react";
import {
  LayoutDashboard,
  Receipt,
  Users,
  Tags,
  Settings,
  PlusCircle,
  FileText,
  CheckSquare,
  TrendingUp,
  BarChart3,
  Target,
  FileBarChart,
} from "lucide-react";
import { navModuleForHref } from "@/lib/modules/registry";

export type AppNavItem = {
  href: string;
  label: string;
  description?: string;
  icon: ComponentType<{ className?: string }>;
  adminOnly?: boolean;
};

export type NavMenuGroup = {
  label: string;
  items: AppNavItem[];
};

export const homeNavItem: AppNavItem = { href: "/dashboard", label: "خانه", icon: LayoutDashboard };

export const moduleNavMenuGroups: NavMenuGroup[] = [
  {
    label: "مالی",
    items: [
      {
        href: "/expenses",
        label: "هزینه‌ها",
        description: "ثبت و مدیریت فاکتورها",
        icon: Receipt,
      },
      { href: "/expenses/new", label: "ثبت هزینه", icon: PlusCircle },
      {
        href: "/income",
        label: "درآمد",
        description: "منابع درآمد و فاکتورها",
        icon: TrendingUp,
      },
      {
        href: "/analytics",
        label: "تحلیل",
        description: "نمودارها و گزارش‌ها",
        icon: BarChart3,
      },
      {
        href: "/financial/goals",
        label: "اهداف مالی",
        description: "تعیین و پیگیری اهداف",
        icon: Target,
      },
      {
        href: "/financial/reports",
        label: "گزارش مالی",
        description: "خلاصه وضعیت مالی",
        icon: FileBarChart,
      },
    ],
  },
  {
    label: "جلسات و وظایف",
    items: [
      {
        href: "/meeting-minutes",
        label: "صورتجلسات",
        description: "آرشیو جلسات هیئت‌مدیره",
        icon: FileText,
      },
      {
        href: "/tasks",
        label: "وظایف",
        description: "برد کانبان و صف کار",
        icon: CheckSquare,
      },
    ],
  },
];

/** Primary app navigation (includes home). */
export const moduleNavItems: AppNavItem[] = [
  homeNavItem,
  ...moduleNavMenuGroups.flatMap((group) => group.items),
];

export const adminNavItems: AppNavItem[] = [
  {
    href: "/meeting-minutes/new",
    label: "ثبت صورتجلسه",
    description: "ایجاد صورتجلسه جدید",
    icon: PlusCircle,
    adminOnly: true,
  },
  {
    href: "/admin/users",
    label: "کاربران",
    description: "مدیریت کاربران",
    icon: Users,
    adminOnly: true,
  },
  {
    href: "/admin/cost-types",
    label: "انواع هزینه",
    description: "دسته‌بندی هزینه‌ها",
    icon: Tags,
    adminOnly: true,
  },
];

export const settingsNavItem: AppNavItem = {
  href: "/settings",
  label: "تنظیمات",
  description: "امنیت و پیکربندی",
  icon: Settings,
};

/** Tiles on the dashboard home (no home link). */
export const dashboardModuleItems: AppNavItem[] = moduleNavItems.filter(
  (item) => item.href !== "/dashboard" && item.description,
);

export function filterNavByModules<T extends { href: string }>(
  items: T[],
  moduleEnabled: Record<string, boolean> | null,
): T[] {
  return items.filter((item) => {
    const moduleKey = navModuleForHref(item.href);
    if (!moduleKey) return true;
    if (!moduleEnabled) return true;
    return moduleEnabled[moduleKey] === true;
  });
}

export function filterNavMenuGroups(
  groups: NavMenuGroup[],
  moduleEnabled: Record<string, boolean> | null,
): NavMenuGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: filterNavByModules(group.items, moduleEnabled),
    }))
    .filter((group) => group.items.length > 0);
}
