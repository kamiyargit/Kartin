"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { Menu, X, LogOut, ChevronDown } from "lucide-react";
import {
  adminNavItems,
  filterNavByModules,
  filterNavMenuGroups,
  homeNavItem,
  moduleNavItems,
  moduleNavMenuGroups,
  settingsNavItem,
  type AppNavItem,
  type NavMenuGroup,
} from "@/lib/nav-config";
import { cn } from "@/lib/utils";
import { isAdminRole } from "@/lib/deployment-client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  menuItemRtlClass,
  menuLabelRtlClass,
  menuTriggerRtlClass,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppLogo } from "@/components/app-logo";
import { useAppSettings } from "@/components/app-settings-provider";

type AppShellProps = {
  children: React.ReactNode;
  user: {
    fullName: string;
    role: string;
    avatarUrl?: string | null;
  };
};

type NavItem = AppNavItem;

function NavMenuLabel({
  label,
  icon: Icon,
}: {
  label: string;
  icon: NavItem["icon"];
}) {
  return (
    <span className={menuLabelRtlClass}>
      <Icon className="h-4 w-4 shrink-0 opacity-90" aria-hidden />
      <span>{label}</span>
    </span>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onNavigate,
  compact,
}: NavItem & { active: boolean; onNavigate?: () => void; compact?: boolean }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "rounded-lg text-sm transition",
        compact
          ? cn(menuTriggerRtlClass, "w-auto max-w-none px-2.5 py-1.5")
          : cn(menuItemRtlClass, "px-3 py-2"),
        active
          ? "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400"
          : "text-slate-600 hover:bg-slate-100 dark:text-gh-fg-emphasis dark:hover:bg-gh-neutral",
      )}
      dir="rtl"
    >
      <NavMenuLabel label={label} icon={Icon} />
    </Link>
  );
}

function NavSection({
  title,
  items,
  activeHref,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  activeHref: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-gh-fg-muted">
        {title}
      </p>
      {items.map((item) => (
        <NavLink key={item.href} {...item} active={item.href === activeHref} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

function DropdownNavItem({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <DropdownMenuItem asChild>
      <Link
        href={item.href}
        className={cn(
          menuItemRtlClass,
          "cursor-pointer px-2",
          active && "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400",
        )}
        dir="rtl"
      >
        <NavMenuLabel label={item.label} icon={Icon} />
      </Link>
    </DropdownMenuItem>
  );
}

function DesktopNavDropdown({
  label,
  groups,
  flatItems,
  activeHref,
}: {
  label: string;
  groups?: NavMenuGroup[];
  flatItems?: NavItem[];
  activeHref: string;
}) {
  const resolvedGroups = groups ?? [];
  const resolvedFlat = flatItems ?? [];
  const isActive =
    resolvedFlat.some((item) => item.href === activeHref) ||
    resolvedGroups.some((group) => group.items.some((item) => item.href === activeHref));

  const useNestedSubmenus = resolvedGroups.length > 1;

  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            menuTriggerRtlClass,
            "w-auto max-w-none font-normal",
            isActive && "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-400",
          )}
          dir="rtl"
        >
          <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
          <span>{label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-[11rem]">
        {useNestedSubmenus
          ? resolvedGroups.map((group, index) => (
              <span key={group.label} className="contents">
                {index > 0 ? <DropdownMenuSeparator /> : null}
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>{group.label}</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    {group.items.map((item) => (
                      <DropdownNavItem key={item.href} item={item} active={item.href === activeHref} />
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              </span>
            ))
          : null}
        {!useNestedSubmenus && resolvedGroups.length === 1
          ? resolvedGroups[0].items.map((item) => (
              <DropdownNavItem key={item.href} item={item} active={item.href === activeHref} />
            ))
          : null}
        {!useNestedSubmenus && resolvedGroups.length === 0
          ? resolvedFlat.map((item) => (
              <DropdownNavItem key={item.href} item={item} active={item.href === activeHref} />
            ))
          : null}
        {useNestedSubmenus && resolvedFlat.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            {resolvedFlat.map((item) => (
              <DropdownNavItem key={item.href} item={item} active={item.href === activeHref} />
            ))}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moduleEnabled, setModuleEnabled] = useState<Record<string, boolean> | null>(null);
  const { appNameFa, logoUrl } = useAppSettings();
  const isAdmin = isAdminRole(user.role);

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

  const visibleModuleItems = filterNavByModules(moduleNavItems, moduleEnabled);
  const visibleModuleGroups = filterNavMenuGroups(moduleNavMenuGroups, moduleEnabled);
  const visibleAdminItems = isAdmin ? adminNavItems : [];

  const allItems = isAdmin
    ? [...visibleModuleItems, ...adminNavItems, settingsNavItem]
    : [...visibleModuleItems, settingsNavItem];

  const activeHref =
    [...allItems]
      .filter((item) => {
        if (item.href === "/settings") {
          return (
            pathname === "/settings" ||
            pathname.startsWith("/settings/") ||
            pathname.startsWith("/admin/settings")
          );
        }
        if (item.href === "/dashboard") {
          return pathname === "/dashboard";
        }
        return pathname === item.href || pathname.startsWith(`${item.href}/`);
      })
      .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? "";

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);

  const showModulesDropdown = visibleModuleGroups.length > 0;

  return (
    <div className="pwa-shell flex min-h-screen flex-col bg-slate-50 dark:bg-gh-canvas">
      <header className="sticky top-0 z-40 shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-gh-border dark:bg-gh-canvas-subtle/90">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:h-16">
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? "بستن منو" : "باز کردن منو"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
              {logoUrl ? (
                <AppLogo src={logoUrl} size={28} className="h-7 w-7 rounded" />
              ) : null}
              <span className="truncate text-base font-bold text-primary-700 dark:text-primary-400 sm:text-lg">
                {appNameFa}
              </span>
            </Link>
          </div>

          <nav
            className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex"
            aria-label="منوی اصلی"
          >
            <NavLink {...homeNavItem} active={homeNavItem.href === activeHref} compact />
            {showModulesDropdown && (
              <DesktopNavDropdown
                label="ماژول‌ها"
                groups={visibleModuleGroups}
                activeHref={activeHref}
              />
            )}
            {isAdmin && visibleAdminItems.length > 0 && (
              <DesktopNavDropdown
                label="مدیریت"
                flatItems={visibleAdminItems}
                activeHref={activeHref}
              />
            )}
            <NavLink {...settingsNavItem} active={settingsNavItem.href === activeHref} compact />
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:ms-auto sm:gap-2">
            <span className="hidden max-w-[8rem] truncate text-sm text-slate-600 dark:text-gh-fg-muted md:inline lg:max-w-none">
              {user.fullName}
            </span>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="h-4 w-4" />
              خروج
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              onClick={() => signOut({ callbackUrl: "/login" })}
              aria-label="خروج"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <>
            <button
              type="button"
              className="fixed inset-0 top-14 z-30 bg-black/40 lg:hidden sm:top-16"
              onClick={closeMobile}
              aria-label="بستن منو"
            />
            <nav
              className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-slate-200 bg-white p-3 shadow-lg dark:border-gh-border dark:bg-gh-canvas-subtle sm:max-h-[calc(100dvh-4rem)] lg:hidden"
              aria-label="منوی موبایل"
            >
              <div className="flex flex-col gap-4">
                <NavSection
                  title="ماژول‌ها"
                  items={visibleModuleItems}
                  activeHref={activeHref}
                  onNavigate={closeMobile}
                />
                {isAdmin && (
                  <NavSection
                    title="مدیریت"
                    items={adminNavItems}
                    activeHref={activeHref}
                    onNavigate={closeMobile}
                  />
                )}
                <NavSection
                  title="سیستم"
                  items={[settingsNavItem]}
                  activeHref={activeHref}
                  onNavigate={closeMobile}
                />
                <div className="border-t border-slate-200 pt-2 text-sm text-slate-600 dark:border-gh-border dark:text-gh-fg-muted">
                  {user.fullName}
                </div>
              </div>
            </nav>
          </>
        )}
      </header>
      <main className="pwa-shell-scroll mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}
