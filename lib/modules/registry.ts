import { AppModuleKey } from "@/lib/modules/app-module-key";

export type ModuleDefinition = {
  key: AppModuleKey;
  labelFa: string;
  pagePrefixes: string[];
  apiPrefixes: string[];
};

export const ALL_MODULE_KEYS: AppModuleKey[] = [
  AppModuleKey.CONTACTS,
  AppModuleKey.REMINDERS,
  AppModuleKey.CALENDAR,
  AppModuleKey.FINANCIAL,
];

export const MODULE_REGISTRY: Record<AppModuleKey, ModuleDefinition> = {
  [AppModuleKey.CONTACTS]: {
    key: AppModuleKey.CONTACTS,
    labelFa: "مخاطبین",
    pagePrefixes: ["/contacts"],
    apiPrefixes: ["/api/income/sources"],
  },
  [AppModuleKey.REMINDERS]: {
    key: AppModuleKey.REMINDERS,
    labelFa: "یادآورها",
    pagePrefixes: ["/tasks"],
    apiPrefixes: ["/api/tasks", "/api/task-boards", "/api/task-meta"],
  },
  [AppModuleKey.CALENDAR]: {
    key: AppModuleKey.CALENDAR,
    labelFa: "تقویم",
    pagePrefixes: ["/calendar"],
    apiPrefixes: ["/api/tasks", "/api/task-boards", "/api/task-meta"],
  },
  [AppModuleKey.FINANCIAL]: {
    key: AppModuleKey.FINANCIAL,
    labelFa: "مالی",
    pagePrefixes: [
      "/expenses",
      "/income",
      "/analytics",
      "/financial",
    ],
    apiPrefixes: [
      "/api/expenses",
      "/api/income",
      "/api/invoices",
      "/api/dashboard",
      "/api/financial",
    ],
  },
};

export function moduleForApiPath(pathname: string): AppModuleKey | null {
  const path = pathname.split("?")[0];
  if (path === "/api/income/sources" || path.startsWith("/api/income/sources/")) {
    return AppModuleKey.CONTACTS;
  }
  for (const def of Object.values(MODULE_REGISTRY)) {
    for (const prefix of def.apiPrefixes) {
      if (prefix === "/api/income/sources") continue;
      if (path === prefix || path.startsWith(`${prefix}/`)) {
        return def.key;
      }
    }
  }
  return null;
}

export function moduleForPagePath(pathname: string): AppModuleKey | null {
  for (const def of Object.values(MODULE_REGISTRY)) {
    for (const prefix of def.pagePrefixes) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
        return def.key;
      }
    }
  }
  return null;
}

/** Nav entries gated by module (href prefix → module). */
export const NAV_MODULE_BY_HREF: Record<string, AppModuleKey> = {
  "/expenses": AppModuleKey.FINANCIAL,
  "/income": AppModuleKey.FINANCIAL,
  "/analytics": AppModuleKey.FINANCIAL,
  "/financial": AppModuleKey.FINANCIAL,
  "/tasks": AppModuleKey.REMINDERS,
  "/calendar": AppModuleKey.CALENDAR,
  "/contacts": AppModuleKey.CONTACTS,
};

const NAV_MODULE_PREFIXES = Object.keys(NAV_MODULE_BY_HREF).sort(
  (a, b) => b.length - a.length,
);

export function navModuleForHref(href: string): AppModuleKey | null {
  const exact = NAV_MODULE_BY_HREF[href];
  if (exact) return exact;
  for (const prefix of NAV_MODULE_PREFIXES) {
    if (href === prefix || href.startsWith(`${prefix}/`)) {
      return NAV_MODULE_BY_HREF[prefix];
    }
  }
  return null;
}
