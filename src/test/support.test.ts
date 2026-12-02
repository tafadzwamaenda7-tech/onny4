import { describe, expect, it } from "vitest";
import {
  addDays,
  dueOnFor,
  isTicketOpen,
  nextTicketId,
  sampleSupportTickets,
  ticketDueLabel,
  ticketIsOverdue,
  ticketTotals,
} from "@/lib/support-sample";

describe("support tickets", () => {
  it("counts the active queue without closing resolved tickets", () => {
    const totals = ticketTotals(sampleSupportTickets);
    expect(totals.active).toBe(4);
    expect(totals.open).toBe(2);
    expect(totals.inProgress).toBe(1);
    expect(totals.waiting).toBe(1);
    expect(totals.urgent).toBe(1);
    expect(totals.closed).toBe(2);
  });

  it("flags only open tickets past their SLA", () => {
    const overdue = sampleSupportTickets.filter(ticketIsOverdue);
    expect(overdue.map((ticket) => ticket.id)).toEqual(["TKT-104"]);
    const resolved = sampleSupportTickets.find((ticket) => ticket.id === "TKT-099");
    expect(resolved && isTicketOpen(resolved)).toBe(false);
    expect(ticketDueLabel(overdue[0]!)).toBe("1 day overdue");
  });

  it("derives SLA dates from priority", () => {
    expect(dueOnFor("urgent", "2026-11-13")).toBe("2026-11-14");
    expect(dueOnFor("normal", "2026-11-13")).toBe("2026-11-17");
    expect(addDays("2026-11-30", 2)).toBe("2026-12-02");
  });

  it("keeps ticket ids sequential", () => {
    expect(nextTicketId(sampleSupportTickets)).toBe("TKT-105");
    expect(nextTicketId([])).toBe("TKT-101");
  });
});
