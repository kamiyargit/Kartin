/** Mirrors `AppModuleKey` in prisma/schema.prisma */
export const AppModuleKey = {
  CONTACTS: "CONTACTS",
  REMINDERS: "REMINDERS",
  CALENDAR: "CALENDAR",
  FINANCIAL: "FINANCIAL",
} as const;

export type AppModuleKey = (typeof AppModuleKey)[keyof typeof AppModuleKey];
