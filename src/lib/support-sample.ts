import { SAMPLE_TODAY } from "@/lib/fleet-sample";

export type TicketCategory = "Driver" | "Client" | "Vehicle" | "Billing" | "Access" | "Safety";
export type TicketPriority = "urgent" | "high" | "normal" | "low";
export type TicketStatus = "open" | "in_progress" | "waiting" | "resolved" | "closed";
export type TicketChannel = "Inbox" | "Phone" | "Walk-in" | "Driver app";

export type TicketUpdate = {
  id: string;
  at: string;
  by: string;
  text: string;
  kind: "opened" | "note" | "status";
};

export type SupportTicket = {
  id: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester: string;
  requesterKind: "Driver" | "Client" | "Supplier" | "Workshop" | "Staff";
  requesterId?: string;
  channel: TicketChannel;
  openedOn: string;
  dueOn: string;
  assignee: string | null;
  linkedRef?: string;
  detail: string;
  updates: TicketUpdate[];
};

export const ticketCategories: TicketCategory[] = [
  "Driver",
  "Client",
  "Vehicle",
  "Billing",
  "Access",
  "Safety",
];

export const ticketPriorities: TicketPriority[] = ["urgent", "high", "normal", "low"];
export const ticketStatuses: TicketStatus[] = [
  "open",
  "in_progress",
  "waiting",
  "resolved",
  "closed",
];
export const ticketChannels: TicketChannel[] = ["Inbox", "Phone", "Walk-in", "Driver app"];

export const slaDays: Record<TicketPriority, number> = {
  urgent: 1,
  high: 2,
  normal: 4,
  low: 7,
};

export const priorityTone: Record<TicketPriority, "danger" | "warn" | "info" | "neutral"> = {
  urgent: "danger",
  high: "warn",
  normal: "info",
  low: "neutral",
};

export const statusTone: Record<TicketStatus, "danger" | "warn" | "info" | "success" | "neutral"> =
  {
    open: "warn",
    in_progress: "info",
    waiting: "neutral",
    resolved: "success",
    closed: "neutral",
  };

export const ticketStatusLabel: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  waiting: "Waiting on requester",
  resolved: "Resolved",
  closed: "Closed",
};

function utcDate(iso: string) {
  const [year = 1970, month = 1, day = 1] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function daysBetween(from: string, to: string) {
  return Math.round((utcDate(to) - utcDate(from)) / 86_400_000);
}

export function addDays(iso: string, days: number) {
  const date = new Date(utcDate(iso));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dueOnFor(priority: TicketPriority, from = SAMPLE_TODAY) {
  return addDays(from, slaDays[priority]);
}

export function isTicketOpen(ticket: SupportTicket) {
  return ticket.status === "open" || ticket.status === "in_progress" || ticket.status === "waiting";
}

export function ticketIsOverdue(ticket: SupportTicket) {
  return isTicketOpen(ticket) && ticket.dueOn < SAMPLE_TODAY;
}

export function ticketDueLabel(ticket: SupportTicket) {
  if (!isTicketOpen(ticket)) return ticket.status === "resolved" ? "Resolved" : "Closed";
  const days = daysBetween(SAMPLE_TODAY, ticket.dueOn);
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

export function ticketTotals(tickets: SupportTicket[]) {
  const active = tickets.filter(isTicketOpen);
  return {
    open: active.filter((ticket) => ticket.status === "open").length,
    inProgress: active.filter((ticket) => ticket.status === "in_progress").length,
    waiting: active.filter((ticket) => ticket.status === "waiting").length,
    active: active.length,
    urgent: active.filter((ticket) => ticket.priority === "urgent").length,
    overdue: active.filter(ticketIsOverdue).length,
    closed: tickets.filter((ticket) => ticket.status === "resolved" || ticket.status === "closed")
      .length,
  };
}

export function nextTicketId(tickets: SupportTicket[]) {
  const highest = tickets.reduce((max, ticket) => {
    const value = Number(ticket.id.replace(/\D/g, ""));
    return Number.isFinite(value) && value > max ? value : max;
  }, 100);
  return `TKT-${highest + 1}`;
}

export function ticketTimeLabel(at: string) {
  const [datePart = at, timePart] = at.split("T");
  const date = new Date(`${datePart}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  return timePart ? `${date} · ${timePart}` : date;
}

export const sampleSupportTickets: SupportTicket[] = [
  {
    id: "TKT-104",
    subject: "Brake pedal feels soft on AGL 4524",
    category: "Safety",
    priority: "urgent",
    status: "open",
    requester: "Casper",
    requesterKind: "Driver",
    requesterId: "DRV-11",
    channel: "Driver app",
    openedOn: "2026-11-11",
    dueOn: "2026-11-12",
    assignee: "Rutendo Chuma",
    linkedRef: "AGL 4524",
    detail:
      "Pedal travels further than usual before the van slows. Casper has parked the vehicle and will not take a street shift until the bay checks the brakes.",
    updates: [
      {
        id: "UPD-104-1",
        at: "2026-11-11T17:42",
        by: "Casper",
        text: "Opened from the driver app after the afternoon shift.",
        kind: "opened",
      },
      {
        id: "UPD-104-2",
        at: "2026-11-13T07:05",
        by: "Rutendo Chuma",
        text: "Called the driver. Vehicle is parked at the Avondale bay for inspection.",
        kind: "note",
      },
    ],
  },
  {
    id: "TKT-103",
    subject: "Tracker went offline after the Gweru run",
    category: "Vehicle",
    priority: "high",
    status: "in_progress",
    requester: "Mafukidze",
    requesterKind: "Driver",
    requesterId: "DRV-12",
    channel: "Inbox",
    openedOn: "2026-11-11",
    dueOn: "2026-11-13",
    assignee: "Rutendo Chuma",
    linkedRef: "AHA 0917",
    detail:
      "No live position since Wednesday evening. The vehicle is still on the road and dispatch cannot see it on the map.",
    updates: [
      {
        id: "UPD-103-1",
        at: "2026-11-11T19:20",
        by: "Mafukidze",
        text: "Opened from the driver inbox.",
        kind: "opened",
      },
      {
        id: "UPD-103-2",
        at: "2026-11-12T08:10",
        by: "Rutendo Chuma",
        text: "Asked the workshop to recharge the tracker and confirm the next ping.",
        kind: "status",
      },
    ],
  },
  {
    id: "TKT-101",
    subject: "Kariba invoice shows two extra days",
    category: "Billing",
    priority: "normal",
    status: "open",
    requester: "Kariba Retreat",
    requesterKind: "Client",
    requesterId: "ACC-5520",
    channel: "Inbox",
    openedOn: "2026-11-12",
    dueOn: "2026-11-16",
    assignee: null,
    linkedRef: "HIR-33",
    detail:
      "The client says the invoice covers four days but the confirmed booking was two. They are holding payment until the hire record is checked.",
    updates: [
      {
        id: "UPD-101-1",
        at: "2026-11-12T11:35",
        by: "Kariba Retreat",
        text: "Opened from the client inbox.",
        kind: "opened",
      },
    ],
  },
  {
    id: "TKT-102",
    subject: "Cannot finish sign-in after changing phones",
    category: "Access",
    priority: "normal",
    status: "waiting",
    requester: "Paradza",
    requesterKind: "Driver",
    requesterId: "DRV-13",
    channel: "Phone",
    openedOn: "2026-11-10",
    dueOn: "2026-11-14",
    assignee: "Rutendo Chuma",
    detail:
      "The one-time code goes to the old number. Waiting for Paradza to send the new number in writing before the account is released.",
    updates: [
      {
        id: "UPD-102-1",
        at: "2026-11-10T09:15",
        by: "Rutendo Chuma",
        text: "Opened after a phone call from the invited driver.",
        kind: "opened",
      },
      {
        id: "UPD-102-2",
        at: "2026-11-11T15:30",
        by: "Rutendo Chuma",
        text: "Requested the new number on the account thread. Waiting on the driver.",
        kind: "status",
      },
    ],
  },
  {
    id: "TKT-099",
    subject: "Driver arrived late for the Bulawayo pickup",
    category: "Client",
    priority: "high",
    status: "resolved",
    requester: "Delta Beverages",
    requesterKind: "Client",
    requesterId: "ACC-5518",
    channel: "Inbox",
    openedOn: "2026-11-09",
    dueOn: "2026-11-11",
    assignee: "Tariro Mutasa",
    linkedRef: "HIR-34",
    detail:
      "The client flagged a 40 minute delay at the depot. Dispatch confirmed the pickup time and the sales desk sent a written apology.",
    updates: [
      {
        id: "UPD-099-1",
        at: "2026-11-09T08:05",
        by: "Delta Beverages",
        text: "Opened from the client inbox.",
        kind: "opened",
      },
      {
        id: "UPD-099-2",
        at: "2026-11-10T10:20",
        by: "Tariro Mutasa",
        text: "Confirmed the delay with dispatch and sent the client a revised pickup time.",
        kind: "note",
      },
      {
        id: "UPD-099-3",
        at: "2026-11-10T10:22",
        by: "Tariro Mutasa",
        text: "Marked resolved.",
        kind: "status",
      },
    ],
  },
  {
    id: "TKT-098",
    subject: "October payslip copy",
    category: "Driver",
    priority: "low",
    status: "closed",
    requester: "Bindu",
    requesterKind: "Driver",
    requesterId: "DRV-16",
    channel: "Walk-in",
    openedOn: "2026-11-05",
    dueOn: "2026-11-12",
    assignee: "Rutendo Chuma",
    detail: "Requested a printed copy of the October payslip for a bank application.",
    updates: [
      {
        id: "UPD-098-1",
        at: "2026-11-05T14:00",
        by: "Rutendo Chuma",
        text: "Opened at the support desk.",
        kind: "opened",
      },
      {
        id: "UPD-098-2",
        at: "2026-11-06T09:10",
        by: "Rutendo Chuma",
        text: "Payslip printed and collected. Ticket closed.",
        kind: "status",
      },
    ],
  },
];
