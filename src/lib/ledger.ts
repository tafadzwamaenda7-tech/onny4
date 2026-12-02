import {
  SAMPLE_TODAY,
  type CashRecord,
  type Expense,
  type ExpenseCategory,
  type Hire,
  type Settlement,
} from "@/lib/fleet-sample";
import type { Driver, SampleTrip } from "@/lib/driver-sample";

export type LedgerAccount =
  | "Fare income"
  | "Hire income"
  | "Fuel"
  | "Maintenance"
  | "Tyres"
  | "Compliance"
  | "Tracker"
  | "Fines"
  | "Hire costs"
  | "Other"
  | "Driver cash"
  | "Operating account";

export type LedgerSource = "Trip" | "Hire" | "Expense" | "Cash" | "Bank";

export type LedgerEntry = {
  id: string;
  date: string;
  label: string;
  detail: string;
  account: LedgerAccount;
  source: LedgerSource;
  direction: "in" | "out" | "transfer";
  amount: number;
  status: "posted" | "pending";
};

export type LedgerFilter = "all" | "income" | "spend" | "cash" | "bank";

export type LedgerInputs = {
  trips: SampleTrip[];
  hires: Hire[];
  expenses: Expense[];
  cashRecords: CashRecord[];
  settlements: Settlement[];
  drivers: Driver[];
  date?: string;
};

const expenseAccount: Record<ExpenseCategory, LedgerAccount> = {
  Fuel: "Fuel",
  Maintenance: "Maintenance",
  Tyres: "Tyres",
  Compliance: "Compliance",
  Tracker: "Tracker",
  Fines: "Fines",
  "Hire costs": "Hire costs",
  Other: "Other",
};

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

export function buildLedger({
  trips,
  hires,
  expenses,
  cashRecords,
  settlements,
  drivers,
  date = SAMPLE_TODAY,
}: LedgerInputs): LedgerEntry[] {
  const driverName = (driverId: string) =>
    drivers.find((driver) => driver.id === driverId)?.name ?? driverId;

  const entries: LedgerEntry[] = [
    ...trips.map((trip) => ({
      id: trip.id,
      date,
      label: `${trip.payment} fare · ${trip.origin} → ${trip.destination}`,
      detail: `${trip.time} · ${trip.distance.toFixed(1)} km · ${trip.minutes} min`,
      account: "Fare income" as const,
      source: "Trip" as const,
      direction: "in" as const,
      amount: trip.fare,
      status: "posted" as const,
    })),
    ...hires
      .filter((hire) => hire.status !== "cancelled")
      .map((hire) => ({
        id: hire.id,
        date: hire.startOn,
        label: `Hire · ${hire.client}`,
        detail: `${hire.destination} · ${hire.days} ${hire.days === 1 ? "day" : "days"}`,
        account: "Hire income" as const,
        source: "Hire" as const,
        direction: "in" as const,
        amount: hire.price,
        status: hire.status === "upcoming" ? ("pending" as const) : ("posted" as const),
      })),
    ...expenses.map((expense) => ({
      id: expense.id,
      date: expense.date,
      label: `${expense.category} · ${expense.note}`,
      detail: `${expense.paidFrom} · proof ${expense.proof}`,
      account: expenseAccount[expense.category],
      source: "Expense" as const,
      direction: "out" as const,
      amount: expense.amount,
      status: "posted" as const,
    })),
    ...cashRecords.map((record) => {
      const banked = record.status === "banked";
      return {
        id: record.id,
        date: record.date,
        label: banked ? "Driver cash banked" : "Cash with driver",
        detail: `${driverName(record.driverId)} · ${record.reference}`,
        account: banked ? ("Operating account" as const) : ("Driver cash" as const),
        source: "Cash" as const,
        direction: "transfer" as const,
        amount: record.amount,
        status: banked ? ("posted" as const) : ("pending" as const),
      };
    }),
    ...settlements.map((settlement) => ({
      id: settlement.id,
      date: settlement.date,
      label: settlement.status === "settled" ? "Wallet batch settled" : "Wallet batch in transit",
      detail: `${settlement.reference} · ${settlement.destination}`,
      account: "Operating account" as const,
      source: "Bank" as const,
      direction: "transfer" as const,
      amount: settlement.amount,
      status: settlement.status === "settled" ? ("posted" as const) : ("pending" as const),
    })),
  ];

  return entries.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function filterLedger(entries: LedgerEntry[], filter: LedgerFilter): LedgerEntry[] {
  if (filter === "income") return entries.filter((entry) => entry.direction === "in");
  if (filter === "spend") return entries.filter((entry) => entry.direction === "out");
  if (filter === "cash") return entries.filter((entry) => entry.source === "Cash");
  if (filter === "bank") return entries.filter((entry) => entry.source === "Bank");
  return entries;
}

export function ledgerTotals(entries: LedgerEntry[]) {
  const posted = entries.filter((entry) => entry.status === "posted");
  const income = sum(
    posted.filter((entry) => entry.direction === "in").map((entry) => entry.amount),
  );
  const spend = sum(
    posted.filter((entry) => entry.direction === "out").map((entry) => entry.amount),
  );
  const pending = sum(
    entries.filter((entry) => entry.status === "pending").map((entry) => entry.amount),
  );
  const cashWithDrivers = sum(
    entries
      .filter((entry) => entry.status === "pending" && entry.account === "Driver cash")
      .map((entry) => entry.amount),
  );
  const banked = sum(
    posted.filter((entry) => entry.direction === "transfer").map((entry) => entry.amount),
  );
  return {
    income: round(income),
    spend: round(spend),
    net: round(income - spend),
    pending: round(pending),
    cashWithDrivers: round(cashWithDrivers),
    banked: round(banked),
    postedCount: posted.length,
  };
}

export function ledgerCsv(entries: LedgerEntry[]) {
  const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const flow = { in: "Money in", out: "Money out", transfer: "Transfer" } as const;
  const header = [
    "Date",
    "Entry",
    "Account",
    "Detail",
    "Reference",
    "Flow",
    "Amount USD",
    "Status",
  ];
  return [
    header.map(cell).join(","),
    ...entries.map((entry) =>
      [
        entry.date,
        entry.label,
        entry.account,
        entry.detail,
        entry.id,
        flow[entry.direction],
        entry.amount.toFixed(2),
        entry.status === "posted" ? "Posted" : "Pending",
      ]
        .map(cell)
        .join(","),
    ),
  ].join("\r\n");
}

export function ledgerFileName(date = SAMPLE_TODAY) {
  return `onny4-ledger-${date}.csv`;
}

export type CashReconciliationRow = {
  driverId: string;
  expected: number;
  counted: number;
  banked: number;
  variance: number;
  status: "matched" | "short" | "over" | "no trips";
};

export type CashReconciliation = {
  date: string;
  rows: CashReconciliationRow[];
  expected: number;
  counted: number;
  variance: number;
  banked: number;
  exceptions: number;
};

const statusRank: Record<CashReconciliationRow["status"], number> = {
  short: 0,
  over: 1,
  "no trips": 2,
  matched: 3,
};

export function cashReconciliation({
  trips,
  cashRecords,
  date = SAMPLE_TODAY,
}: {
  trips: SampleTrip[];
  cashRecords: CashRecord[];
  date?: string | undefined;
}): CashReconciliation {
  const cashTrips = trips.filter((trip) => trip.payment.toLowerCase() === "cash");
  const dayRecords = cashRecords.filter((record) => record.date === date);
  const ids = new Set<string>([
    ...cashTrips.map((trip) => trip.driverId),
    ...dayRecords.map((record) => record.driverId),
  ]);

  const rows: CashReconciliationRow[] = [...ids]
    .map((driverId) => {
      const expected = round(
        sum(cashTrips.filter((trip) => trip.driverId === driverId).map((trip) => trip.fare)),
      );
      const records = dayRecords.filter((record) => record.driverId === driverId);
      const counted = round(sum(records.map((record) => record.amount)));
      const banked = round(
        sum(records.filter((record) => record.status === "banked").map((record) => record.amount)),
      );
      const variance = round(counted - expected);
      const status: CashReconciliationRow["status"] =
        Math.abs(variance) < 0.005
          ? "matched"
          : expected === 0
            ? "no trips"
            : variance < 0
              ? "short"
              : "over";
      return { driverId, expected, counted, banked, variance, status };
    })
    .sort(
      (a, b) => statusRank[a.status] - statusRank[b.status] || a.driverId.localeCompare(b.driverId),
    );

  return {
    date,
    rows,
    expected: round(sum(rows.map((row) => row.expected))),
    counted: round(sum(rows.map((row) => row.counted))),
    variance: round(sum(rows.map((row) => row.variance))),
    banked: round(sum(rows.map((row) => row.banked))),
    exceptions: rows.filter((row) => row.status !== "matched").length,
  };
}

export function reconciliationSnapshot(input: {
  trips: SampleTrip[];
  cashRecords: CashRecord[];
  settlements: Settlement[];
  expenses: Expense[];
  date?: string | undefined;
}) {
  const cash = cashReconciliation({
    trips: input.trips,
    cashRecords: input.cashRecords,
    date: input.date,
  });
  const dayExpenses = input.expenses.filter((expense) => expense.date === cash.date);
  return {
    cash,
    spendToday: round(sum(dayExpenses.map((expense) => expense.amount))),
    spendCount: dayExpenses.length,
    pendingSettlements: round(
      sum(
        input.settlements
          .filter((settlement) => settlement.status === "pending")
          .map((settlement) => settlement.amount),
      ),
    ),
  };
}

export type ReconciliationRun = {
  id: string;
  date: string;
  by: string;
  note: string;
  expected: number;
  counted: number;
  variance: number;
  exceptions: number;
  drivers: number;
};

export const sampleReconciliationRuns: ReconciliationRun[] = [
  {
    id: "REC-12",
    date: "2026-11-12",
    by: "Accounting desk",
    note: "CBZ batch 5512 matched; two hand-ins banked.",
    expected: 44,
    counted: 44,
    variance: 0,
    exceptions: 0,
    drivers: 2,
  },
  {
    id: "REC-11",
    date: "2026-11-11",
    by: "Accounting desk",
    note: "Overdue hand-in referred to dispatch.",
    expected: 22,
    counted: 22,
    variance: 0,
    exceptions: 0,
    drivers: 1,
  },
];

export function nextReconciliationId(runs: ReconciliationRun[]) {
  return `REC-${13 + runs.length}`;
}
