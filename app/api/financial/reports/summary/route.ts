import { AppModuleKey, Currency } from "@prisma/client";
import dayjs from "dayjs";
import { requireModule, jsonError } from "@/lib/auth-helpers";
import { reportsSummaryQuerySchema } from "@/lib/validation/financial";
import { buildPeriodSummary } from "@/lib/financial/aggregations";

export async function GET(req: Request) {
  try {
    await requireModule(AppModuleKey.FINANCIAL);
    const { searchParams } = new URL(req.url);
    const parsed = reportsSummaryQuerySchema.safeParse({
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
      currency: searchParams.get("currency") ?? Currency.TOMAN,
    });
    if (!parsed.success) {
      return Response.json({ error: "پارامترهای بازه تاریخ نامعتبر است." }, { status: 400 });
    }

    const start = dayjs(parsed.data.startDate).startOf("day").toDate();
    const end = dayjs(parsed.data.endDate).endOf("day").toDate();
    if (end < start) {
      return Response.json({ error: "تاریخ پایان باید بعد از شروع باشد." }, { status: 400 });
    }

    const rangeDays = dayjs(end).diff(dayjs(start), "day") + 1;
    const prevEnd = dayjs(start).subtract(1, "day").endOf("day").toDate();
    const prevStart = dayjs(prevEnd)
      .subtract(rangeDays - 1, "day")
      .startOf("day")
      .toDate();

    const currency = parsed.data.currency;
    const [current, previous] = await Promise.all([
      buildPeriodSummary({ start, end }, currency),
      buildPeriodSummary({ start: prevStart, end: prevEnd }, currency),
    ]);

    return Response.json({
      range: {
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
      },
      previousRange: {
        startDate: dayjs(prevStart).format("YYYY-MM-DD"),
        endDate: dayjs(prevEnd).format("YYYY-MM-DD"),
      },
      current,
      previous,
      comparison: {
        revenueDelta: (BigInt(current.revenueActual) - BigInt(previous.revenueActual)).toString(),
        expensesDelta: (BigInt(current.expensesActual) - BigInt(previous.expensesActual)).toString(),
        netProfitDelta: (BigInt(current.netProfit) - BigInt(previous.netProfit)).toString(),
      },
      accountingNote:
        "درآمد بر اساس وجوه دریافت‌شده (نقدی) محاسبه می‌شود؛ مطالبات معوق در سود لحاظ نمی‌شوند.",
    });
  } catch (error) {
    return jsonError(error);
  }
}
