# Kartin financial accounting rules

Org-level **cash-basis** recognition for goals and reports.

## Revenue (actual)

- Source: `IncomeRecord`
- `RECEIVED`: full `amount`
- `PARTIAL`: `receivedAmount` when set; otherwise excluded from actual revenue and flagged as insufficient data
- `PENDING` / `CANCELLED`: not counted as revenue

## Expenses (actual)

- Source: `Expense` where `deletedAt` is null, summed by `factorDate` in range

## Net profit

- `revenueActual - expensesActual` per currency
- No separate COGS until cost types are marked as COGS

## Savings goals

- Same as net profit over the goal window (labeled as income minus expenses)

## Receivables (outstanding)

- Outstanding income (`PENDING` / `PARTIAL` unpaid portion)
- Invoices `SENT` or `OVERDUE` without paid linked income
- **Not** included in revenue totals

## Payables (outstanding)

- Unpaid `ExpenseFinancierShare` balances (v1)
- **Not** double-counted as expenses

## Forecasts vs actual

- Goal expected progress uses linear time interpolation only
- UI distinguishes actual progress from expected progress
