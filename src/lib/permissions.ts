import type { AccountRole } from "@/lib/fleet-sample";

export type Capability =
  | "settings.manage"
  | "team.manage"
  | "partners.manage"
  | "blacklist.manage"
  | "drivers.manage"
  | "driver.status"
  | "dispatch.manage"
  | "dispatch.trip"
  | "checks.manage"
  | "checks.record"
  | "fleet.manage"
  | "driverdocs.manage"
  | "faults.manage"
  | "faults.report"
  | "tickets.decide"
  | "money.manage"
  | "cash.record"
  | "cash.bank"
  | "cash.signoff"
  | "expenses.manage"
  | "hires.manage"
  | "reports.view"
  | "support.tickets"
  | "workshop.parts"
  | "ledger.manage"
  | "roster.manage"
  | "roster.clock"
  | "leave.request"
  | "leave.decide"
  | "incidents.report"
  | "incidents.manage"
  | "sos.raise"
  | "sos.respond";

const matrix: Record<Capability, AccountRole[]> = {
  "settings.manage": ["owner", "admin"],
  "team.manage": ["owner", "admin"],
  "partners.manage": ["owner", "admin", "sales"],
  "blacklist.manage": ["owner", "admin", "manager"],
  "drivers.manage": ["owner", "admin", "manager"],
  "driver.status": ["owner", "admin", "manager", "support", "driver"],
  "dispatch.manage": ["owner", "admin", "manager"],
  "dispatch.trip": ["owner", "admin", "manager", "driver"],
  "checks.manage": ["owner", "admin", "manager"],
  "checks.record": ["owner", "admin", "manager", "driver"],
  "fleet.manage": ["owner", "admin", "manager", "mechanic"],
  "driverdocs.manage": ["owner", "admin", "manager", "support"],
  "faults.manage": ["owner", "admin", "manager", "mechanic"],
  "faults.report": ["owner", "admin", "manager", "mechanic", "driver"],
  "tickets.decide": ["owner", "admin", "manager"],
  "money.manage": ["owner", "admin", "accounting"],
  "cash.record": ["owner", "admin", "manager", "accounting", "driver"],
  "cash.bank": ["owner", "admin", "accounting"],
  "cash.signoff": ["owner", "admin"],
  "expenses.manage": ["owner", "admin", "accounting"],
  "hires.manage": ["owner", "admin", "manager", "sales"],
  "reports.view": ["owner", "admin", "manager", "accounting", "sales"],
  "support.tickets": ["owner", "admin", "manager", "support"],
  "workshop.parts": ["owner", "admin", "manager", "mechanic"],
  "ledger.manage": ["owner", "admin", "accounting"],
  "roster.manage": ["owner", "admin", "manager"],
  "roster.clock": ["owner", "admin", "manager", "driver"],
  "leave.request": ["owner", "admin", "manager", "support", "driver"],
  "leave.decide": ["owner", "admin", "manager"],
  "incidents.report": ["owner", "admin", "manager", "support", "mechanic", "driver"],
  "incidents.manage": ["owner", "admin", "manager", "support"],
  "sos.raise": ["driver"],
  "sos.respond": ["owner", "admin", "manager", "support"],
};

export function can(role: AccountRole, capability: Capability) {
  return matrix[capability].includes(role);
}

export function deniedMessage(capability: Capability) {
  return `Your role cannot ${capability.replace(".", " ")}. Ask the owner or an admin.`;
}
