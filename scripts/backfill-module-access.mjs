import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const MODULE_KEYS = ["CONTACTS", "REMINDERS", "CALENDAR", "FINANCIAL"];

async function main() {
  const users = await prisma.user.findMany({ select: { id: true } });
  for (const { id } of users) {
    for (const moduleKey of MODULE_KEYS) {
      await prisma.userModuleAccess.upsert({
        where: { userId_moduleKey: { userId: id, moduleKey } },
        update: {},
        create: { userId: id, moduleKey, enabled: true },
      });
    }
  }
  console.log(`Backfilled module access for ${users.length} users.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
