import {
  SAMPLE_TODAY,
  expiryLabel,
  expiryTone,
  money,
  type CashRecord,
  type ComplianceDocument,
  type DriverDocument,
  type Expense,
  type ExpenseCategory,
  type Hire,
  type Incident,
  type LeaveRequest,
  type RosterShift,
  type SosAlert,
  type Vehicle,
} from "@/lib/fleet-sample";
import type { Driver } from "@/lib/driver-sample";

export type ReportId =
  "fleet" | "revenue" | "expenses" | "cash" | "compliance" | "people" | "roster";

export type PeriodId = "week" | "month" | "30d" | "all";

export type ReportColumn = { key: string; label: string; align?: "right" };
export type ReportRow = Record<string, string>;
export type ReportGroup = { key: string; label: string; rows: ReportRow[] };
export type ReportMetric = { label: string; value: string; caption: string };

export type Report = {
  id: ReportId;
  title: string;
  description: string;
  periodLabel: string;
  scopeLabel: string;
  columns: ReportColumn[];
  groups: ReportGroup[];
  metrics: ReportMetric[];
  empty: string;
  rowCount: number;
};

export type ReportInputs = {
  vehicles: Vehicle[];
  drivers: Driver[];
  hires: Hire[];
  expenses: Expense[];
  cashRecords: CashRecord[];
  documents: ComplianceDocument[];
  driverDocuments: DriverDocument[];
  incidents: Incident[];
  leaveRequests: LeaveRequest[];
  rosterShifts: RosterShift[];
  sosAlerts: SosAlert[];
};

export type ReportFilters = {
  period: PeriodId;
  vehicleId: string | null;
  query: string;
};

export const reportChoices: { value: ReportId; label: string }[] = [
  { value: "fleet", label: "Fleet profitability" },
  { value: "revenue", label: "Hire revenue" },
  { value: "expenses", label: "Expenses" },
  { value: "cash", label: "Cash & banking" },
  { value: "roster", label: "Roster hours" },
  { value: "compliance", label: "Compliance register" },
  { value: "people", label: "People & safety" },
];

export const periodChoices: { value: PeriodId; label: string }[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All sample records" },
];

function shiftIso(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function longDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function sampleTodayLabel() {
  return longDate(SAMPLE_TODAY);
}

export function periodRange(period: PeriodId): { from: string; to: string; label: string } | null {
  if (period === "all") return null;
  const to = SAMPLE_TODAY;
  if (period === "month") {
    const from = `${SAMPLE_TODAY.slice(0, 7)}-01`;
    return { from, to, label: `${shortDate(from)} – ${shortDate(to)} ${to.slice(0, 4)}` };
  }
  if (period === "30d") {
    const from = shiftIso(to, -29);
    return { from, to, label: `${shortDate(from)} – ${shortDate(to)} ${to.slice(0, 4)}` };
  }
  const weekday = new Date(`${SAMPLE_TODAY}T00:00:00Z`).getUTCDay();
  const from = shiftIso(to, -((weekday + 6) % 7));
  return { from, to, label: `${shortDate(from)} – ${shortDate(to)} ${to.slice(0, 4)}` };
}

function inRange(iso: string, range: { from: string; to: string } | null) {
  if (!range) return true;
  return iso >= range.from && iso <= range.to;
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function hoursBetween(start: string, end: string) {
  const [sh = 0, sm = 0] = start.split(":").map(Number);
  const [eh = 0, em = 0] = end.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

function hoursLabel(value: number) {
  return Number.isInteger(value) ? `${value} h` : `${value.toFixed(1)} h`;
}

type Placed = { group: string; row: ReportRow; sort?: string };

function toGroups(placed: Placed[], order: { key: string; label: string }[]): ReportGroup[] {
  const groups: ReportGroup[] = [];
  for (const entry of order) {
    const rows = placed.filter((item) => item.group === entry.key).map((item) => item.row);
    if (rows.length) groups.push({ key: entry.key, label: entry.label, rows });
  }
  return groups;
}

function matchesQuery(row: ReportRow, query: string) {
  if (!query.trim()) return true;
  const needle = query.trim().toLowerCase();
  return Object.values(row).some((value) => value.toLowerCase().includes(needle));
}

const expenseCategories: ExpenseCategory[] = [
  "Fuel",
  "Maintenance",
  "Tyres",
  "Compliance",
  "Tracker",
  "Fines",
  "Hire costs",
  "Other",
];

const cashStatusOrder = [
  { key: "disputed", label: "Disputed" },
  { key: "overdue", label: "Overdue" },
  { key: "pending", label: "Waiting to bank" },
  { key: "banked", label: "Banked" },
];

const shiftStatusOrder = [
  { key: "active", label: "On shift now" },
  { key: "scheduled", label: "Still to start" },
  { key: "completed", label: "Closed out" },
  { key: "missed", label: "Missed" },
];

function vehicleStatusLabel(status: Vehicle["status"]) {
  if (status === "active") return "Active";
  if (status === "workshop") return "Workshop";
  return "Idle";
}

export function buildReport(id: ReportId, filters: ReportFilters, inputs: ReportInputs): Report {
  const range = periodRange(filters.period);
  const periodLabel = range ? range.label : "All sample records";
  const vehicle = filters.vehicleId
    ? inputs.vehicles.find((item) => item.id === filters.vehicleId)
    : undefined;
  const scopeLabel = vehicle ? `${vehicle.plate} only` : "Whole fleet";

  const plate = (vehicleId: string | null) =>
    inputs.vehicles.find((item) => item.id === vehicleId)?.plate ?? "Unassigned";
  const driver = (driverId: string | null) =>
    inputs.drivers.find((item) => item.id === driverId)?.name ?? "Unassigned";
  const driverVehicle = (driverId: string) =>
    inputs.drivers.find((item) => item.id === driverId)?.vehicleId ?? null;
  const inScope = (vehicleId: string | null) =>
    !filters.vehicleId || vehicleId === filters.vehicleId;

  const finish = (
    title: string,
    description: string,
    columns: ReportColumn[],
    groups: ReportGroup[],
    metrics: ReportMetric[],
    empty: string,
  ): Report => {
    const filtered = groups
      .map((group) => ({
        ...group,
        rows: group.rows.filter((row) => matchesQuery(row, filters.query)),
      }))
      .filter((group) => group.rows.length > 0);
    return {
      id,
      title,
      description,
      periodLabel,
      scopeLabel,
      columns,
      groups: filtered,
      metrics,
      empty,
      rowCount: filtered.reduce((total, group) => total + group.rows.length, 0),
    };
  };

  if (id === "fleet") {
    const vehicles = inputs.vehicles.filter((item) => inScope(item.id));
    const placed: Placed[] = [];
    let income = 0;
    let costs = 0;
    let earning = 0;
    for (const item of vehicles) {
      const hireIncome = sum(
        inputs.hires
          .filter(
            (hire) =>
              hire.vehicleId === item.id &&
              hire.status !== "cancelled" &&
              inRange(hire.startOn, range),
          )
          .map((hire) => hire.price),
      );
      const runningCost = sum(
        inputs.expenses
          .filter((expense) => expense.vehicleId === item.id && inRange(expense.date, range))
          .map((expense) => expense.amount),
      );
      income += hireIncome;
      costs += runningCost;
      if (hireIncome > 0) earning += 1;
      const net = hireIncome - runningCost;
      placed.push({
        group: item.status,
        row: {
          plate: item.plate,
          driver: driver(item.driverId),
          status: vehicleStatusLabel(item.status),
          odometer: `${item.odometer.toLocaleString("en-US")} km`,
          income: money(hireIncome),
          costs: money(runningCost),
          net: `${net < 0 ? "−" : ""}${money(Math.abs(net))}`,
        },
      });
    }
    const groups = toGroups(placed, [
      { key: "active", label: "Active vehicles" },
      { key: "workshop", label: "In the workshop" },
      { key: "idle", label: "Idle / unassigned" },
    ]);
    const net = income - costs;
    return finish(
      "Fleet profitability",
      "Hire income against running costs, per vehicle. Fuel, tyres, workshop, and fines all land here.",
      [
        { key: "plate", label: "Vehicle" },
        { key: "driver", label: "Driver" },
        { key: "status", label: "State" },
        { key: "odometer", label: "Odometer", align: "right" },
        { key: "income", label: "Hire income", align: "right" },
        { key: "costs", label: "Costs", align: "right" },
        { key: "net", label: "Net", align: "right" },
      ],
      groups,
      [
        {
          label: "Hire income",
          value: money(income),
          caption: "Booked, active, and completed hires",
        },
        { label: "Running costs", value: money(costs), caption: "Logged expenses in period" },
        {
          label: "Net position",
          value: `${net < 0 ? "−" : ""}${money(Math.abs(net))}`,
          caption: net < 0 ? "Spending ahead of hire income" : "Hire income covers costs",
        },
        {
          label: "Vehicles earning",
          value: `${earning}/${vehicles.length}`,
          caption: "Cars with hire income in period",
        },
      ],
      "No vehicles match this scope.",
    );
  }

  if (id === "revenue") {
    const hires = inputs.hires
      .filter((hire) => inRange(hire.startOn, range) && inScope(hire.vehicleId))
      .sort((a, b) => b.startOn.localeCompare(a.startOn));
    const placed: Placed[] = hires.map((hire) => ({
      group: hire.status === "cancelled" ? "cancelled" : "booked",
      row: {
        ref: hire.id,
        date: shortDate(hire.startOn),
        client: hire.client,
        vehicle: plate(hire.vehicleId),
        days: `${hire.days} ${hire.days === 1 ? "day" : "days"}`,
        status: hire.status[0]?.toUpperCase() + hire.status.slice(1),
        price: money(hire.price),
      },
    }));
    const booked = hires.filter((hire) => hire.status !== "cancelled");
    const completed = hires.filter((hire) => hire.status === "completed");
    const pipeline = hires.filter((hire) => hire.status === "active" || hire.status === "upcoming");
    return finish(
      "Hire revenue",
      "Confirmed hires, finished trips, and the pipeline still to run.",
      [
        { key: "ref", label: "Hire" },
        { key: "date", label: "Starts" },
        { key: "client", label: "Client" },
        { key: "vehicle", label: "Vehicle" },
        { key: "days", label: "Duration" },
        { key: "status", label: "Status" },
        { key: "price", label: "Value", align: "right" },
      ],
      toGroups(placed, [
        { key: "booked", label: "Booked hires" },
        { key: "cancelled", label: "Cancelled" },
      ]),
      [
        {
          label: "Hire income",
          value: money(sum(booked.map((hire) => hire.price))),
          caption: "Excludes cancellations",
        },
        {
          label: "Completed",
          value: money(sum(completed.map((hire) => hire.price))),
          caption: `${completed.length} finished hires`,
        },
        {
          label: "Pipeline",
          value: money(sum(pipeline.map((hire) => hire.price))),
          caption: `${pipeline.length} active or upcoming`,
        },
        { label: "Hires booked", value: `${booked.length}`, caption: "In the selected period" },
      ],
      "No hires start in this period.",
    );
  }

  if (id === "expenses") {
    const expenses = inputs.expenses
      .filter((expense) => inRange(expense.date, range) && inScope(expense.vehicleId))
      .sort((a, b) => b.date.localeCompare(a.date));
    const placed: Placed[] = expenses.map((expense) => ({
      group: expense.category,
      row: {
        date: shortDate(expense.date),
        category: expense.category,
        vehicle: plate(expense.vehicleId),
        note: expense.note,
        paidFrom: expense.paidFrom,
        amount: money(expense.amount),
      },
    }));
    const totals = new Map<string, number>();
    for (const expense of expenses) {
      totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
    }
    const largest = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    const total = sum(expenses.map((expense) => expense.amount));
    return finish(
      "Expenses",
      "Every logged cost with its vehicle, payer, and proof trail.",
      [
        { key: "date", label: "Date" },
        { key: "category", label: "Category" },
        { key: "vehicle", label: "Vehicle" },
        { key: "note", label: "Detail" },
        { key: "paidFrom", label: "Paid from" },
        { key: "amount", label: "Amount", align: "right" },
      ],
      toGroups(
        placed,
        expenseCategories.map((category) => ({ key: category, label: category })),
      ),
      [
        { label: "Total spend", value: money(total), caption: `${expenses.length} records` },
        {
          label: "Largest category",
          value: largest ? largest[0] : "—",
          caption: largest ? money(largest[1]) : "No expenses logged",
        },
        {
          label: "Average record",
          value: money(expenses.length ? total / expenses.length : 0),
          caption: "Per logged expense",
        },
        {
          label: "Fuel & tyres",
          value: money((totals.get("Fuel") ?? 0) + (totals.get("Tyres") ?? 0)),
          caption: "Direct running cost",
        },
      ],
      "No expenses logged in this period.",
    );
  }

  if (id === "cash") {
    const records = inputs.cashRecords
      .filter((record) => inRange(record.date, range) && inScope(driverVehicle(record.driverId)))
      .sort((a, b) => b.date.localeCompare(a.date));
    const placed: Placed[] = records.map((record) => ({
      group: record.status,
      row: {
        date: shortDate(record.date),
        driver: driver(record.driverId),
        source: record.source,
        status: record.status[0]?.toUpperCase() + record.status.slice(1),
        reference: record.reference,
        amount: money(record.amount),
      },
    }));
    const byStatus = (status: CashRecord["status"]) =>
      sum(records.filter((record) => record.status === status).map((record) => record.amount));
    return finish(
      "Cash & banking",
      "Driver hand-ins, what is still with drivers, and what has reached the company account.",
      [
        { key: "date", label: "Date" },
        { key: "driver", label: "Driver" },
        { key: "source", label: "Source" },
        { key: "status", label: "Status" },
        { key: "reference", label: "Reference" },
        { key: "amount", label: "Amount", align: "right" },
      ],
      toGroups(placed, cashStatusOrder),
      [
        {
          label: "Collected",
          value: money(sum(records.map((record) => record.amount))),
          caption: `${records.length} hand-ins`,
        },
        {
          label: "Waiting to bank",
          value: money(byStatus("pending")),
          caption: "With drivers / dispatch",
        },
        {
          label: "Overdue",
          value: money(byStatus("overdue")),
          caption: "Past the banking cut-off",
        },
        {
          label: "Disputed",
          value: money(byStatus("disputed")),
          caption: "Under review by accounting",
        },
        { label: "Banked", value: money(byStatus("banked")), caption: "Confirmed by accounting" },
      ],
      "No cash records in this period.",
    );
  }

  if (id === "roster") {
    const shifts = inputs.rosterShifts
      .filter((shift) => inRange(shift.date, range) && inScope(shift.vehicleId))
      .sort((a, b) => b.date.localeCompare(a.date) || a.start.localeCompare(b.start));
    const placed: Placed[] = shifts.map((shift) => {
      const hours = hoursBetween(shift.start, shift.end);
      return {
        group: shift.status,
        row: {
          date: shortDate(shift.date),
          driver: driver(shift.driverId),
          planned: `${shift.start}–${shift.end}`,
          actual: shift.clockIn ? `${shift.clockIn}–${shift.clockOut ?? "open"}` : "—",
          vehicle: plate(shift.vehicleId),
          status:
            shift.status === "active"
              ? "On shift"
              : shift.status === "scheduled"
                ? "Scheduled"
                : shift.status === "completed"
                  ? "Completed"
                  : "Missed",
          hours: hoursLabel(hours),
        },
      };
    });
    const worked = sum(
      shifts
        .filter((shift) => shift.clockIn && shift.clockOut)
        .map((shift) => hoursBetween(shift.clockIn ?? shift.start, shift.clockOut ?? shift.end)),
    );
    return finish(
      "Roster hours",
      "Planned shifts next to what actually happened at the wheel.",
      [
        { key: "date", label: "Date" },
        { key: "driver", label: "Driver" },
        { key: "planned", label: "Planned" },
        { key: "actual", label: "Actual" },
        { key: "vehicle", label: "Vehicle" },
        { key: "status", label: "Status" },
        { key: "hours", label: "Hours", align: "right" },
      ],
      toGroups(placed, shiftStatusOrder),
      [
        { label: "Shifts", value: `${shifts.length}`, caption: "Rostered in period" },
        {
          label: "Completed",
          value: `${shifts.filter((shift) => shift.status === "completed").length}`,
          caption: "Clocked out cleanly",
        },
        { label: "Hours worked", value: hoursLabel(worked), caption: "Finished clock in–out" },
        {
          label: "Missed",
          value: `${shifts.filter((shift) => shift.status === "missed").length}`,
          caption: "Handovers not taken",
        },
      ],
      "No shifts rostered in this period.",
    );
  }

  if (id === "compliance") {
    const vehicleDocs = inputs.documents
      .filter((doc) => inScope(doc.vehicleId))
      .map((doc) => ({
        group: "vehicle",
        row: {
          document: doc.kind,
          holder: `Vehicle · ${plate(doc.vehicleId)}`,
          reference: doc.reference,
          expires: shortDate(doc.expiresOn),
          sortKey: doc.expiresOn,
          left: expiryLabel(doc.expiresOn),
          state:
            expiryTone(doc.expiresOn) === "overdue"
              ? "Expired"
              : expiryTone(doc.expiresOn) === "ok"
                ? "Valid"
                : "Due soon",
        },
      }));
    const driverDocs = inputs.driverDocuments
      .filter((doc) => inScope(driverVehicle(doc.driverId)))
      .map((doc) => ({
        group: "driver",
        row: {
          document: doc.kind,
          holder: `Driver · ${driver(doc.driverId)}`,
          reference: doc.reference,
          expires: shortDate(doc.expiresOn),
          sortKey: doc.expiresOn,
          left: expiryLabel(doc.expiresOn),
          state:
            expiryTone(doc.expiresOn) === "overdue"
              ? "Expired"
              : expiryTone(doc.expiresOn) === "ok"
                ? "Valid"
                : "Due soon",
        },
      }));
    const all = [...vehicleDocs, ...driverDocs].sort((a, b) =>
      a.row.sortKey.localeCompare(b.row.sortKey),
    );
    const expired = all.filter((item) => item.row.state === "Expired").length;
    const dueSoon = all.filter((item) => item.row.state === "Due soon").length;
    return finish(
      "Compliance register",
      "Fitness, licences, permits, and driver papers with their expiry runway.",
      [
        { key: "document", label: "Document" },
        { key: "holder", label: "Held by" },
        { key: "reference", label: "Reference" },
        { key: "expires", label: "Expires" },
        { key: "left", label: "Runway" },
        { key: "state", label: "State" },
      ],
      toGroups(all, [
        { key: "vehicle", label: "Vehicle documents" },
        { key: "driver", label: "Driver documents" },
      ]),
      [
        { label: "On file", value: `${all.length}`, caption: "Vehicle and driver papers" },
        { label: "Expired", value: `${expired}`, caption: "Ground the vehicle or driver" },
        { label: "Due soon", value: `${dueSoon}`, caption: "Within 30 days" },
        { label: "Valid", value: `${all.length - expired - dueSoon}`, caption: "No action needed" },
      ],
      "No documents match this scope.",
    );
  }

  // people
  const incidents = inputs.incidents
    .filter((incident) => inRange(incident.occurredOn, range) && inScope(incident.vehicleId))
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
  const leave = inputs.leaveRequests
    .filter(
      (request) => inRange(request.filedOn, range) && inScope(driverVehicle(request.driverId)),
    )
    .sort((a, b) => b.filedOn.localeCompare(a.filedOn));
  const alerts = inputs.sosAlerts
    .filter((alert) => inRange(alert.raisedOn, range) && inScope(alert.vehicleId))
    .sort((a, b) => b.raisedOn.localeCompare(a.raisedOn));
  const placed: Placed[] = [
    ...incidents.map((incident) => ({
      group: "incident",
      sort: incident.occurredOn,
      row: {
        date: shortDate(incident.occurredOn),
        kind: `${incident.kind} · ${incident.severity}`,
        person: driver(incident.driverId),
        detail: `${incident.location} · ${incident.detail}`,
        status: incident.status[0]?.toUpperCase() + incident.status.slice(1),
        days: "—",
      },
    })),
    ...leave.map((request) => ({
      group: "leave",
      sort: request.filedOn,
      row: {
        date: shortDate(request.filedOn),
        kind: `Leave · ${request.kind}`,
        person: driver(request.driverId),
        detail: `${shortDate(request.from)} – ${shortDate(request.to)} · ${request.reason}`,
        status: request.status[0]?.toUpperCase() + request.status.slice(1),
        days: `${request.days}`,
      },
    })),
    ...alerts.map((alert) => ({
      group: "sos",
      sort: alert.raisedOn,
      row: {
        date: shortDate(alert.raisedOn),
        kind: "SOS",
        person: driver(alert.driverId),
        detail: `${alert.location}${alert.note ? ` · ${alert.note}` : ""}`,
        status: alert.status[0]?.toUpperCase() + alert.status.slice(1),
        days: "—",
      },
    })),
  ];
  placed.sort((a, b) => (b.sort ?? "").localeCompare(a.sort ?? ""));
  const approvedDays = sum(
    leave.filter((request) => request.status === "approved").map((request) => request.days),
  );
  return finish(
    "People & safety",
    "Incidents, leave, and SOS alerts filed in the period.",
    [
      { key: "date", label: "Date" },
      { key: "kind", label: "Kind" },
      { key: "person", label: "Person" },
      { key: "detail", label: "Detail" },
      { key: "status", label: "Status" },
      { key: "days", label: "Days", align: "right" },
    ],
    toGroups(placed, [
      { key: "incident", label: "Incidents" },
      { key: "leave", label: "Leave requests" },
      { key: "sos", label: "SOS alerts" },
    ]),
    [
      {
        label: "Incidents",
        value: `${incidents.length}`,
        caption: `${incidents.filter((item) => item.status !== "resolved").length} still open`,
      },
      { label: "Leave days", value: `${approvedDays}`, caption: "Approved in period" },
      {
        label: "Leave waiting",
        value: `${leave.filter((request) => request.status === "pending").length}`,
        caption: "Owner or manager decision",
      },
      {
        label: "SOS alerts",
        value: `${alerts.length}`,
        caption: `${alerts.filter((alert) => alert.status !== "resolved").length} live`,
      },
    ],
    "Nothing filed in this period.",
  );
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function reportCsv(report: Report): string {
  const header = ["Group", ...report.columns.map((column) => column.label)];
  const lines = [header.map(csvCell).join(",")];
  for (const group of report.groups) {
    for (const row of group.rows) {
      lines.push(
        [group.label, ...report.columns.map((column) => row[column.key] ?? "")]
          .map(csvCell)
          .join(","),
      );
    }
  }
  return lines.join("\r\n");
}

export function reportFileName(report: Report, period: PeriodId) {
  const range = periodRange(period);
  return `onny4-${report.id}${range ? `-${range.from}-to-${range.to}` : "-all"}.csv`;
}
