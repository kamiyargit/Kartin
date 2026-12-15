/**
 * One-off: copy tenant admin from per-slug DB (kartin_{slug}) into shared DATABASE_URL.
 * Usage: node scripts/sync-unified-dev-tenant.mjs <slug>
 */
import { PrismaClient } from "@prisma/client";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/sync-unified-dev-tenant.mjs <slug>");
  process.exit(1);
}

const mainUrl = process.env.DATABASE_URL;
if (!mainUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const tenantUrl = mainUrl.replace(/\/([^/]+)$/, `/kartin_${slug}`);
const main = new PrismaClient({ datasources: { db: { url: mainUrl } } });
const isolated = new PrismaClient({ datasources: { db: { url: tenantUrl } } });

try {
  const user = await isolated.user.findFirst({
    where: { OR: [{ role: "SUPER_ADMIN" }, { isSuperAdmin: true }] },
    orderBy: { createdAt: "asc" },
  });
  if (!user) {
    console.error(`No super admin in ${tenantUrl}`);
    process.exit(1);
  }

  const { id: _id, createdAt, updatedAt, ...data } = user;
  const saved = await main.user.upsert({
    where: { email: user.email },
    create: { ...data, createdAt, updatedAt },
    update: {
      passwordHash: user.passwordHash,
      fullName: user.fullName,
      username: user.username,
      isActive: true,
    },
  });

  const settings = await isolated.appSettings.findUnique({ where: { id: "default" } });
  if (settings) {
    const { id: _sid, ...settingsData } = settings;
    await main.appSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...settingsData },
      update: settingsData,
    });
  }

  console.log("Synced user", saved.email, "from", slug);
} finally {
  await main.$disconnect();
  await isolated.$disconnect();
}
