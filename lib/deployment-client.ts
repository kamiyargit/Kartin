/** Client-safe deployment helpers (no secrets). */

export function isSelfHostedEnabledClient(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_SELF_HOSTED === "true";
}

export function setupPortalUrl(): string {
  if (process.env.NEXT_PUBLIC_SETUP_PORTAL_URL) {
    return process.env.NEXT_PUBLIC_SETUP_PORTAL_URL;
  }
  if (process.env.NEXT_PUBLIC_SETUP_HOST) {
    const host = process.env.NEXT_PUBLIC_SETUP_HOST;
    const protocol = host.includes("localhost") ? "http" : "https";
    return `${protocol}://${host}/setup`;
  }
  // Same-origin in dev (pnpm dev :3000, Docker unified dev :5568) — avoids production portal URL.
  if (process.env.NODE_ENV === "development") {
    return "/setup";
  }
  const host = "portal.kartin.ir";
  return `https://${host}/setup`;
}

export function setupHost(): string {
  if (process.env.NEXT_PUBLIC_SETUP_HOST) {
    return process.env.NEXT_PUBLIC_SETUP_HOST;
  }
  return "portal.kartin.ir";
}

export function getBaseDomain(): string {
  return process.env.NEXT_PUBLIC_BASE_DOMAIN ?? "kartin.ir";
}

function localTenantPort(): string {
  const fromEnv = process.env.NEXT_PUBLIC_TENANT_PORT;
  if (fromEnv != null && String(fromEnv).trim() !== "") {
    return String(fromEnv).trim().replace(/^:/, "");
  }
  if (process.env.NODE_ENV === "development") return "3000";
  return "5568";
}

export function tenantLoginUrl(slug: string): string {
  const base = getBaseDomain();
  if (process.env.NODE_ENV === "development" || base === "localhost") {
    return `http://${slug}.localhost:${localTenantPort()}/login`;
  }
  return `https://${slug}.${base}/login`;
}

export function isAdminRole(role: string): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

export function isSuperAdminRole(role: string): boolean {
  return role === "SUPER_ADMIN";
}

export function oauthProvidersEnabledClient(): {
  google: boolean;
  github: boolean;
  linkedin: boolean;
} {
  return {
    google: process.env.NEXT_PUBLIC_OAUTH_GOOGLE === "true",
    github: process.env.NEXT_PUBLIC_OAUTH_GITHUB === "true",
    linkedin: process.env.NEXT_PUBLIC_OAUTH_LINKEDIN === "true",
  };
}
