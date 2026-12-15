import { describe, expect, it } from "vitest";
import {
  computeGoalProgressFromActual,
  computeScheduleStatus,
} from "@/lib/financial/goal-progress";
import { Currency } from "@prisma/client";

describe("computeScheduleStatus", () => {
  it("marks ahead when actual exceeds expected by 5+ points", () => {
    expect(computeScheduleStatus(70, 50)).toBe("ahead");
  });
  it("marks behind when actual trails expected by 5+ points", () => {
    expect(computeScheduleStatus(40, 50)).toBe("behind");
  });
  it("marks on_track within band", () => {
    expect(computeScheduleStatus(52, 50)).toBe("on_track");
  });
});

describe("computeGoalProgressFromActual", () => {
  const goal = {
    targetAmount: BigInt(100000) as unknown as import("@prisma/client").Prisma.Decimal,
    currency: Currency.TOMAN,
    startDate: new Date("2025-01-01"),
    endDate: new Date("2025-07-01"),
  };

  it("computes percent and remaining", () => {
    const progress = computeGoalProgressFromActual(goal, BigInt(64000), "ok", new Date("2025-04-01"));
    expect(progress.percent).toBe(64);
    expect(progress.remainingAmount).toBe("36000");
    expect(progress.scheduleStatus).toBeDefined();
  });
});
