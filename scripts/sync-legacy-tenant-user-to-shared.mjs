/**
 * Copy a super-admin from legacy per-slug DB (kartin_{slug}) into the main DATABASE_URL.
 * Usage: node scripts/sync-legacy-tenant-user-to-shared.mjs cuty
 */
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";

for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m && process.env[m[1].trim()] === undefined) {
    process.env[m[1].trim()] = m[2].trim();
  }
}

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/sync-legacy-tenant-user-to-shared.mjs <slug>");
  process.exit(1);
}

const mainUrl = process.env.DATABASE_URL;
if (!mainUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const legacyUrl = (() => {
  const u = new URL(mainUrl);
  u.pathname = `/kartin_${slug.replace(/[^a-z0-9_]/gi, "_")}`;
  return u.toString();
})();

const legacy = new PrismaClient({ datasources: { db: { url: legacyUrl } } });
const main = new PrismaClient({ datasources: { db: { url: mainUrl } } });

try {
  const source = await legacy.user.findFirst({
    where: { isSuperAdmin: true, isActive: true },
    orderBy: { createdAt: "desc" },
  });

  if (!source) {
    console.error(`No super-admin found in legacy DB for slug "${slug}"`);
    process.exit(1);
  }

  let username = source.username;
  const taken = await main.user.findFirst({
    where: { username, NOT: { email: source.email } },
    select: { id: true },
  });
  if (taken) {
    username = `${source.username}_${slug}`.slice(0, 32);
  }

  const user = await main.user.upsert({
    where: { email: source.email },
    update: {
      username,
      passwordHash: source.passwordHash,
      fullName: source.fullName,
      phone: source.phone,
      role: source.role,
      isSuperAdmin: true,
      phoneVerified: source.phoneVerified,
      phoneVerifiedAt: source.phoneVerifiedAt,
      isActive: true,
    },
    create: {
      username,
      email: source.email,
      passwordHash: source.passwordHash,
      fullName: source.fullName,
      phone: source.phone,
      role: source.role,
      isSuperAdmin: true,
      phoneVerified: source.phoneVerified,
      phoneVerifiedAt: source.phoneVerifiedAt,
      isActive: true,
    },
  });

  console.log(
    `Synced ${source.email} into main DB (user id ${user.id}, username ${username}). Run: pnpm db:backfill-modules`,
  );
} finally {
  await legacy.$disconnect();
  await main.$disconnect();
}