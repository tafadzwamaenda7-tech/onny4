import { describe, expect, it } from "vitest";
import { sampleDrivers, sampleTrips } from "@/lib/driver-sample";
import {
  sampleCash,
  sampleExpenses,
  sampleHires,
  sampleSettlements,
  SAMPLE_TODAY,
} from "@/lib/fleet-sample";
import {
  buildLedger,
  cashReconciliation,
  filterLedger,
  ledgerCsv,
  ledgerTotals,
  nextReconciliationId,
  reconciliationSnapshot,
  sampleReconciliationRuns,
} from "@/lib/ledger";

const ledger = buildLedger({
  trips: sampleTrips,
  hires: sampleHires,
  expenses: sampleExpenses,
  cashRecords: sampleCash,
  settlements: sampleSettlements,
  drivers: sampleDrivers,
});

describe("general ledger", () => {
  it("posts trips, hires, expenses, cash, and bank batches", () => {
    expect(ledger.filter((entry) => entry.source === "Trip")).toHaveLength(3);
    expect(ledger.filter((entry) => entry.source === "Hire")).toHaveLength(4);
    expect(ledger.filter((entry) => entry.source === "Expense")).toHaveLength(8);
    expect(ledger.filter((entry) => entry.source === "Cash")).toHaveLength(6);
    expect(ledger.filter((entry) => entry.source === "Bank")).toHaveLength(3);
  });

  it("totals posted income and spend without counting pending pipeline", () => {
    const totals = ledgerTotals(ledger);
    expect(totals.income).toBe(789.5);
    expect(totals.spend).toBe(270);
    expect(totals.net).toBe(519.5);
    expect(totals.banked).toBe(538.5);
    expect(totals.cashWithDrivers).toBe(86.5);
    expect(totals.pending).toBe(1169);
    expect(totals.postedCount).toBe(19);
  });

  it("filters by flow direction and source", () => {
    expect(filterLedger(ledger, "income")).toHaveLength(7);
    expect(filterLedger(ledger, "spend")).toHaveLength(8);
    expect(filterLedger(ledger, "cash")).toHaveLength(6);
    expect(filterLedger(ledger, "bank")).toHaveLength(3);
    expect(filterLedger(ledger, "all")).toHaveLength(24);
  });

  it("exports one CSV row per entry plus a header", () => {
    const rows = ledgerCsv(ledger).split("\r\n");
    expect(rows).toHaveLength(25);
    expect(rows[0]).toContain("Reference");
    expect(rows[0]).toContain("Amount USD");
  });
});

describe("cash reconciliation", () => {
  it("compares today's cash fares with hand-ins per driver", () => {
    const result = cashReconciliation({ trips: sampleTrips, cashRecords: sampleCash });
    expect(result.date).toBe(SAMPLE_TODAY);
    expect(result.rows).toHaveLength(2);
    expect(result.expected).toBe(5);
    expect(result.counted).toBe(102.5);
    expect(result.variance).toBe(97.5);
    expect(result.exceptions).toBe(2);

    const short = result.rows.find((row) => row.driverId === "DRV-10")!;
    expect(short.status).toBe("over");
    expect(short.variance).toBe(59.5);

    const unrecorded = result.rows.find((row) => row.driverId === "DRV-11")!;
    expect(unrecorded.status).toBe("no trips");
    expect(unrecorded.banked).toBe(38);
  });

  it("flags a short hand-in when the driver hands in less than recorded", () => {
    const result = cashReconciliation({
      trips: sampleTrips,
      cashRecords: [{ ...sampleCash[0]!, amount: 2 }],
    });
    const row = result.rows.find((item) => item.driverId === "DRV-10")!;
    expect(row.status).toBe("short");
    expect(row.variance).toBe(-3);
  });

  it("snapshots spend and in-transit settlements for the run", () => {
    const snapshot = reconciliationSnapshot({
      trips: sampleTrips,
      cashRecords: sampleCash,
      settlements: sampleSettlements,
      expenses: sampleExpenses,
    });
    expect(snapshot.cash.exceptions).toBe(2);
    expect(snapshot.spendToday).toBe(0);
    expect(snapshot.spendCount).toBe(0);
    expect(snapshot.pendingSettlements).toBe(102.5);
  });

  it("continues the run sequence from the sample history", () => {
    expect(sampleReconciliationRuns).toHaveLength(2);
    expect(nextReconciliationId(sampleReconciliationRuns)).toBe("REC-15");
  });
});
