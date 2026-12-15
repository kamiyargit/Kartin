-- CreateEnum
CREATE TYPE "AppModuleKey" AS ENUM ('CONTACTS', 'REMINDERS', 'CALENDAR', 'FINANCIAL');
CREATE TYPE "FinancialGoalType" AS ENUM ('REVENUE', 'NET_PROFIT', 'SAVINGS', 'OTHER');
CREATE TYPE "FinancialGoalPeriodPreset" AS ENUM ('THREE_MONTHS', 'SIX_MONTHS', 'ONE_YEAR', 'TWO_YEARS', 'THREE_YEARS', 'CUSTOM');
CREATE TYPE "CostFactorKind" AS ENUM ('FIXED', 'VARIABLE');

-- AlterTable
ALTER TABLE "CostFactorType" ADD COLUMN "kind" "CostFactorKind" NOT NULL DEFAULT 'VARIABLE';
ALTER TABLE "IncomeRecord" ADD COLUMN "receivedAmount" DECIMAL(15,0);

-- CreateTable
CREATE TABLE "UserModuleAccess" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleKey" "AppModuleKey" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedByUserId" TEXT,
    CONSTRAINT "UserModuleAccess_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModuleAccessChange" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "targetUserId" TEXT NOT NULL,
    "moduleKey" "AppModuleKey" NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,
    CONSTRAINT "ModuleAccessChange_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "outcome" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FinancialGoal" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "FinancialGoalType" NOT NULL,
    "targetAmount" DECIMAL(15,0) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'TOMAN',
    "periodPreset" "FinancialGoalPeriodPreset" NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "description" TEXT,
    "createdByUserId" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FinancialGoal_pkey" PRIMARY KEY ("id")
);

-- Indexes & FKs (abbreviated; use prisma migrate for full sync)
CREATE UNIQUE INDEX "UserModuleAccess_userId_moduleKey_key" ON "UserModuleAccess"("userId", "moduleKey");
CREATE INDEX "UserModuleAccess_userId_idx" ON "UserModuleAccess"("userId");
CREATE INDEX "ModuleAccessChange_targetUserId_createdAt_idx" ON "ModuleAccessChange"("targetUserId", "createdAt");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "AuditLog_actorUserId_idx" ON "AuditLog"("actorUserId");
CREATE INDEX "FinancialGoal_deletedAt_idx" ON "FinancialGoal"("deletedAt");
