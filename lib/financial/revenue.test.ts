import { describe, expect, it } from "vitest";
import { Currency, IncomePaymentStatus } from "@prisma/client";
import { recognizedRevenueAmount, outstandingIncomeAmount } from "@/lib/financial/revenue";

describe("recognizedRevenueAmount", () => {
  it("counts received at full amount", () => {
    const r = recognizedRevenueAmount({
      amount: "1000",
      receivedAmount: null,
      currency: Currency.TOMAN,
      paymentStatus: IncomePaymentStatus.RECEIVED,
    });
    expect(r.total).toBe(BigInt(1000));
    expect(r.dataQuality).toBe("ok");
  });

  it("flags partial without receivedAmount as insufficient", () => {
    const r = recognizedRevenueAmount({
      amount: "1000",
      receivedAmount: null,
      currency: Currency.TOMAN,
      paymentStatus: IncomePaymentStatus.PARTIAL,
    });
    expect(r.total).toBe(BigInt(0));
    expect(r.dataQuality).toBe("insufficient");
  });

  it("does not count pending as revenue", () => {
    const r = recognizedRevenueAmount({
      amount: "1000",
      receivedAmount: null,
      currency: Currency.TOMAN,
      paymentStatus: IncomePaymentStatus.PENDING,
    });
    expect(r.total).toBe(BigInt(0));
  });
});

describe("outstandingIncomeAmount", () => {
  it("counts full pending as outstanding", () => {
    expect(
      outstandingIncomeAmount({
        amount: "500",
        receivedAmount: null,
        currency: Currency.TOMAN,
        paymentStatus: IncomePaymentStatus.PENDING,
      }),
    ).toBe(BigInt(500));
  });
});
