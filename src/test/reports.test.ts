import { describe, expect, it } from "vitest";
import { sampleDrivers } from "@/lib/driver-sample";
import {
  cashTotals,
  sampleCash,
  sampleDocuments,
  sampleDriverDocuments,
  sampleExpenses,
  sampleHires,
  sampleIncidents,
  sampleLeaveRequests,
  sampleRosterShifts,
  sampleSosAlerts,
  sampleVehicles,
} from "@/lib/fleet-sample";
import { buildReport, periodRange, reportCsv, type ReportInputs } from "@/lib/reports";

const inputs: ReportInputs = {
  vehicles: sampleVehicles,
  drivers: sampleDrivers,
  hires: sampleHires,
  expenses: sampleExpenses,
  cashRecords: sampleCash,
  documents: sampleDocuments,
  driverDocuments: sampleDriverDocuments,
  incidents: sampleIncidents,
  leaveRequests: sampleLeaveRequests,
  rosterShifts: sampleRosterShifts,
  sosAlerts: sampleSosAlerts,
};

describe("Report periods", () => {
  it("anchors periods to the sample date", () => {
    expect(periodRange("month")).toEqual({
      from: "2026-11-01",
      to: "2026-11-13",
      label: "1 Nov – 13 Nov 2026",
    });
    expect(periodRange("week")?.from).toBe("2026-11-09");
    expect(periodRange("30d")?.from).toBe("2026-10-15");
    expect(periodRange("all")).toBeNull();
  });
});

describe("Report builder", () => {
  const filters = { period: "month" as const, vehicleId: null, query: "" };

  it("balances hire income against expenses", () => {
    const report = buildReport("fleet", filters, inputs);
    expect(report.rowCount).toBe(sampleVehicles.length);
    expect(report.metrics.map((metric) => metric.value)).toEqual([
      "$320.00",
      "$270.00",
      "$50.00",
      "1/10",
    ]);
  });

  it("filters by vehicle", () => {
    const report = buildReport("expenses", { ...filters, vehicleId: "VH-10" }, inputs);
    expect(report.rowCount).toBe(2);
    expect(report.metrics[0]?.value).toBe("$62.00");
  });

  it("searches rows without changing totals", () => {
    const report = buildReport("expenses", { ...filters, query: "Shell" }, inputs);
    expect(report.rowCount).toBe(1);
    expect(report.metrics[0]?.value).toBe("$270.00");
  });

  it("walks the compliance register in expiry order", () => {
    const report = buildReport("compliance", filters, inputs);
    expect(report.rowCount).toBe(sampleDocuments.length + sampleDriverDocuments.length);
    expect(report.groups[0]?.label).toBe("Vehicle documents");
    expect(report.groups[1]?.label).toBe("Driver documents");
  });

  it("exports grouped rows as CSV", () => {
    const report = buildReport("cash", filters, inputs);
    const csv = reportCsv(report);
    expect(csv.split("\r\n")[0]).toBe(
      '"Group","Date","Driver","Source","Status","Reference","Amount"',
    );
    expect(csv).toContain('"Waiting to bank","13 Nov","Tatanda"');
  });

  it("keeps disputed hand-ins visible and outstanding", () => {
    const records = sampleCash.map((record) =>
      record.id === "CASH-88"
        ? { ...record, status: "disputed" as const, disputeNote: "$10 short of fares" }
        : record,
    );
    const totals = cashTotals(records);
    expect(totals.disputed).toBe(64.5);
    expect(totals.pending).toBe(0);
    expect(totals.outstanding).toBe(86.5);

    const report = buildReport("cash", filters, { ...inputs, cashRecords: records });
    expect(report.groups[0]?.label).toBe("Disputed");
    expect(report.metrics.find((metric) => metric.label === "Disputed")?.value).toBe("$64.50");
    expect(report.metrics.find((metric) => metric.label === "Waiting to bank")?.value).toBe(
      "$0.00",
    );
  });
});
