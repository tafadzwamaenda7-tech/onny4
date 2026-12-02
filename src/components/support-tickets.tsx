import { useState } from "react";
import { Check, CircleAlert, Clock, LifeBuoy, Plus, Send, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { Choice, Field, Metric, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { SAMPLE_TODAY } from "@/lib/fleet-sample";
import {
  dueOnFor,
  isTicketOpen,
  priorityTone,
  statusTone,
  ticketCategories,
  ticketChannels,
  ticketDueLabel,
  ticketPriorities,
  ticketStatusLabel,
  ticketTimeLabel,
  ticketTotals,
  ticketIsOverdue,
  type SupportTicket,
  type TicketCategory,
  type TicketChannel,
  type TicketPriority,
} from "@/lib/support-sample";

type Result = { ok: true; id: string } | { ok: false; error: string };

const priorityRank: Record<TicketPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

type Requester = {
  id: string;
  name: string;
  kind: SupportTicket["requesterKind"];
  detail: string;
};

export function SupportTicketsPage() {
  const {
    drivers,
    partners,
    staff,
    supportTickets,
    setSupportTicketStatus,
    addSupportTicketNote,
    assignSupportTicket,
  } = useDriverState();
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState<TicketCategory | "all">("all");
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
  const [confirmBulk, setConfirmBulk] = useState(false);

  const totals = ticketTotals(supportTickets);
  const ordered = [...supportTickets].sort((a, b) => {
    const aActive = isTicketOpen(a) ? 0 : 1;
    const bActive = isTicketOpen(b) ? 0 : 1;
    if (aActive !== bActive) return aActive - bActive;
    if (aActive === 0) {
      const rank = priorityRank[a.priority] - priorityRank[b.priority];
      if (rank !== 0) return rank;
      return a.dueOn.localeCompare(b.dueOn);
    }
    return b.openedOn.localeCompare(a.openedOn);
  });
  const visible = ordered.filter((ticket) => category === "all" || ticket.category === category);
  const needsAttention = visible.filter(
    (ticket) => ticket.status === "open" || ticket.status === "in_progress",
  );
  const waiting = visible.filter((ticket) => ticket.status === "waiting");
  const closed = visible.filter(
    (ticket) => ticket.status === "resolved" || ticket.status === "closed",
  );
  const openTicket = supportTickets.find((ticket) => ticket.id === openId) ?? null;

  const requesters: Requester[] = [
    ...drivers.map((driver) => ({
      id: driver.id,
      name: driver.name,
      kind: "Driver" as const,
      detail: driver.vehicle ?? "No vehicle",
    })),
    ...partners.map((partner) => ({
      id: partner.id,
      name: partner.name,
      kind:
        partner.kind === "client"
          ? ("Client" as const)
          : partner.kind === "supplier"
            ? ("Supplier" as const)
            : partner.kind === "workshop"
              ? ("Workshop" as const)
              : ("Staff" as const),
      detail: partner.handle,
    })),
  ];

  const assignees = [
    ...new Set([
      "Support desk",
      ...staff.map((member) => member.name),
      ...drivers.map((driver) => driver.name),
    ]),
  ];

  const stages = [
    {
      key: "attention",
      label: "Needs attention",
      hint: "Open and in-progress tickets, most urgent first",
      items: needsAttention,
    },
    {
      key: "waiting",
      label: "Waiting on requester",
      hint: "Blocked until the driver or client replies",
      items: waiting,
    },
    {
      key: "closed",
      label: "Resolved & closed",
      hint: "Kept for the record",
      items: closed,
    },
  ];
  const bulkCount = supportTickets.filter(
    (ticket) => isTicketOpen(ticket) && ticket.status !== "waiting",
  ).length;

  function ticketRow(ticket: SupportTicket) {
    const update = ticket.updates[ticket.updates.length - 1];
    return (
      <div className="record-row ticket-row" key={ticket.id}>
        <span>
          <strong>{ticket.subject}</strong>{" "}
          <small>
            {ticket.id} · {ticket.requester} · {ticket.requesterKind} · {ticket.category}
          </small>{" "}
          <small className={ticketIsOverdue(ticket) ? "ticket-due overdue" : "ticket-due"}>
            {compact
              ? `${ticketDueLabel(ticket)} · ${ticket.assignee ?? "Unassigned"}`
              : `${ticketDueLabel(ticket)} · ${ticket.channel}${ticket.linkedRef ? ` · ${ticket.linkedRef}` : ""}${ticket.assignee ? ` · ${ticket.assignee}` : " · Unassigned"}`}
          </small>{" "}
          {!compact && update && (
            <small>
              Last {update.kind === "status" ? "status" : "update"} · {update.by}: {update.text}
            </small>
          )}
        </span>
        <span className="record-fine">
          <Tag tone={statusTone[ticket.status]}>{ticketStatusLabel[ticket.status]}</Tag>{" "}
          <Tag tone={priorityTone[ticket.priority]}>{ticket.priority}</Tag>
          {ticketIsOverdue(ticket) && <Tag tone="danger">Overdue</Tag>}
        </span>
        <div className="approval-actions">
          <Button size="sm" onClick={() => setOpenId(ticket.id)}>
            Open
          </Button>
        </div>
      </div>
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Support account"
        title="Support tickets"
        description="A working inbox for issues: what needs an answer, what is waiting, and what is closed. Tickets stay separate from chat threads."
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus />
            New ticket
          </Button>
        }
      />

      {notice && (
        <Notice>
          <Check />
          {notice}
        </Notice>
      )}

      <div className="metric-grid">
        <Metric
          label="Active tickets"
          value={String(totals.active)}
          caption={`${totals.open} open · ${totals.inProgress} in progress · ${totals.waiting} waiting`}
          tone={totals.active ? "warn" : "success"}
          icon={<Ticket />}
        />
        <Metric
          label="Urgent"
          value={String(totals.urgent)}
          caption="Safety and blocked accounts first"
          tone={totals.urgent ? "danger" : "success"}
          icon={<CircleAlert />}
        />
        <Metric
          label="Past SLA"
          value={String(totals.overdue)}
          caption="Past the promised reply window"
          tone={totals.overdue ? "danger" : "success"}
          icon={<Clock />}
        />
        <Metric
          label="Closed"
          value={String(totals.closed)}
          caption="Resolved and closed on file"
          icon={<Check />}
        />
      </div>

      <Panel
        title="Ticket queue"
        subtitle={`${supportTickets.length} tickets on file · ${formatDate(SAMPLE_TODAY)}`}
      >
        <div className="ticket-filter row-actions">
          <Choice
            label="Filter by category"
            value={category}
            onChange={(value) => setCategory(value as TicketCategory | "all")}
            options={[
              { value: "all", label: "All categories" },
              ...ticketCategories.map((item) => ({ value: item, label: item })),
            ]}
          />
          <div className="segmented" role="group" aria-label="Inbox density">
            <Button
              size="sm"
              variant={compact ? "ghost" : "secondary"}
              aria-pressed={!compact}
              onClick={() => setCompact(false)}
            >
              Detailed
            </Button>
            <Button
              size="sm"
              variant={compact ? "secondary" : "ghost"}
              aria-pressed={compact}
              onClick={() => setCompact(true)}
            >
              Compact
            </Button>
          </div>
        </div>
        <div className="chunk-groups">
          {stages.map((stage) => (
            <div className="chunk-group" key={stage.key}>
              <div className="chunk-head">
                <div>
                  <h3>{stage.label}</h3>
                  <small className="chunk-hint">{stage.hint}</small>
                </div>
                <span className="group-count">{stage.items.length}</span>
              </div>
              {stage.items.length ? (
                <div className="record-list">{stage.items.map((ticket) => ticketRow(ticket))}</div>
              ) : (
                <div className="empty-state compact">
                  <Ticket />
                  <h3>
                    {stage.key === "attention"
                      ? "Nothing needs action"
                      : stage.key === "waiting"
                        ? "Nothing is waiting"
                        : "No closed tickets"}
                  </h3>
                  <p>
                    {stage.key === "attention"
                      ? "Every open issue has an owner and a next step."
                      : stage.key === "waiting"
                        ? "No ticket is blocked on a requester reply."
                        : "Resolved and closed tickets will collect here."}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
                    <Plus />
                    Log a ticket
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="panel-note">
          <LifeBuoy />
          <p>
            Chat answers the driver now. A ticket is the owned record. Driver police tickets stay in
            Approvals.
          </p>
        </div>
        <div className="row-actions">
          <Button variant="outline" onClick={() => setCreating(true)}>
            <Plus />
            Log a ticket
          </Button>
          <Button variant="outline" disabled={!bulkCount} onClick={() => setConfirmBulk(true)}>
            <Clock />
            Mark {bulkCount} waiting
          </Button>
        </div>
      </Panel>

      {openTicket && (
        <TicketDetailDialog
          ticket={openTicket}
          assignees={assignees}
          onClose={() => setOpenId(null)}
          onNotice={setNotice}
          onStatus={setSupportTicketStatus}
          onNote={addSupportTicketNote}
          onAssign={assignSupportTicket}
        />
      )}

      {creating && (
        <NewTicketDialog
          requesters={requesters}
          onClose={(message) => {
            setCreating(false);
            if (message) setNotice(message);
          }}
        />
      )}

      {confirmBulk && (
        <Dialog open onOpenChange={(value) => !value && setConfirmBulk(false)}>
          <DialogContent>
            <DialogTitle>Mark {bulkCount} tickets as waiting?</DialogTitle>
            <DialogDescription>
              They stay open on the queue, but the desk stops chasing them until the requester
              replies.
            </DialogDescription>
            <div className="dialog-actions">
              <Button variant="outline" onClick={() => setConfirmBulk(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const active = supportTickets.filter(
                    (ticket) => isTicketOpen(ticket) && ticket.status !== "waiting",
                  );
                  const failed = active
                    .map((ticket) => setSupportTicketStatus(ticket.id, "waiting"))
                    .filter((result) => !result.ok);
                  const changed = active.length - failed.length;
                  setNotice(
                    failed.length
                      ? `${changed} ticket${changed === 1 ? "" : "s"} set to waiting. ${failed.length} could not be changed: ${failed[0]?.error ?? "Try again."}`
                      : `${changed} ticket${changed === 1 ? "" : "s"} set to waiting.`,
                  );
                  setConfirmBulk(false);
                }}
              >
                <Clock />
                Mark waiting
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </DriverShell>
  );
}

function TicketDetailDialog({
  ticket,
  assignees,
  onClose,
  onNotice,
  onStatus,
  onNote,
  onAssign,
}: {
  ticket: SupportTicket;
  assignees: string[];
  onClose: () => void;
  onNotice: (message: string) => void;
  onStatus: (id: string, status: SupportTicket["status"]) => Result;
  onNote: (id: string, note: string) => Result;
  onAssign: (id: string, assignee: string) => Result;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [assignee, setAssignee] = useState(ticket.assignee ?? "");

  function applyStatus(status: SupportTicket["status"], label: string) {
    const result = onStatus(ticket.id, status);
    if (!result.ok) {
      setError(result.error ?? "That status change was refused.");
      return;
    }
    setError("");
    onNotice(`${ticket.id} ${label}.`);
  }

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="ticket-dialog">
        <DialogTitle>{ticket.subject}</DialogTitle>
        <DialogDescription>
          {ticket.id} · {ticket.requesterKind} · {ticket.channel} · opened{" "}
          {formatDate(ticket.openedOn)}
        </DialogDescription>

        <div className="ticket-meta">
          <span>
            <small>Requester</small>
            <strong>{ticket.requester}</strong>
          </span>
          <span>
            <small>Category</small>
            <strong>{ticket.category}</strong>
          </span>
          <span>
            <small>Priority</small>
            <Tag tone={priorityTone[ticket.priority]}>{ticket.priority}</Tag>
          </span>
          <span>
            <small>Status</small>
            <Tag tone={statusTone[ticket.status]}>{ticketStatusLabel[ticket.status]}</Tag>
          </span>
          <span>
            <small>SLA</small>
            <strong className={ticketIsOverdue(ticket) ? "ticket-due overdue" : "ticket-due"}>
              {ticketDueLabel(ticket)} · {formatDate(ticket.dueOn)}
            </strong>
          </span>
          <span>
            <small>Linked record</small>
            <strong>{ticket.linkedRef ?? "None"}</strong>
          </span>
        </div>

        <p className="ticket-detail">{ticket.detail}</p>

        <div className="ticket-timeline">
          <h3>Activity</h3>
          {ticket.updates.map((update) => (
            <div className={`ticket-update ${update.kind}`} key={update.id}>
              <span>
                <strong>{update.by}</strong> <small>{ticketTimeLabel(update.at)}</small>
              </span>
              <p>{update.text}</p>
            </div>
          ))}
        </div>

        <Field label="Add an update" hint="Internal note for the next person on the desk.">
          <Textarea
            value={note}
            maxLength={240}
            placeholder="Called the driver, vehicle booked in for a brake check."
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
        <div className="row-actions">
          <Button
            size="sm"
            disabled={!note.trim()}
            onClick={() => {
              const result = onNote(ticket.id, note);
              if (!result.ok) {
                setError(result.error ?? "That note was refused.");
                return;
              }
              setNote("");
              setError("");
              onNotice(`Update added to ${ticket.id}.`);
            }}
          >
            <Send />
            Add note
          </Button>
          {ticket.status === "open" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => applyStatus("in_progress", "started")}
            >
              Start work
            </Button>
          )}
          {isTicketOpen(ticket) && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => applyStatus("waiting", "marked waiting")}
              >
                Waiting
              </Button>
              <Button size="sm" onClick={() => applyStatus("resolved", "resolved")}>
                Resolve
              </Button>
              <Button size="sm" variant="ghost" onClick={() => applyStatus("closed", "closed")}>
                Close
              </Button>
            </>
          )}
          {!isTicketOpen(ticket) && (
            <Button size="sm" variant="outline" onClick={() => applyStatus("open", "reopened")}>
              Reopen
            </Button>
          )}
        </div>

        <Field label="Assigned to">
          <Choice
            label="Assigned to"
            value={assignee}
            onChange={(value) => {
              setAssignee(value);
              const result = onAssign(ticket.id, value);
              if (!result.ok) {
                setError(result.error ?? "That assignment was refused.");
                return;
              }
              setError("");
            }}
            options={[
              { value: "", label: "Unassigned" },
              ...assignees.map((name) => ({ value: name, label: name })),
            ]}
          />
        </Field>

        {error && <p className="form-error">{error}</p>}
        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose}>
            Close ticket view
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NewTicketDialog({
  requesters,
  onClose,
}: {
  requesters: Requester[];
  onClose: (message: string) => void;
}) {
  const { createSupportTicket } = useDriverState();
  const [subject, setSubject] = useState("");
  const [requesterId, setRequesterId] = useState("");
  const [category, setCategory] = useState<TicketCategory>("Driver");
  const [priority, setPriority] = useState<TicketPriority>("normal");
  const [channel, setChannel] = useState<TicketChannel>("Inbox");
  const [linkedRef, setLinkedRef] = useState("");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Log a support ticket</DialogTitle>
        <DialogDescription>
          Tickets are tracked separately from chat. Give the next person enough detail to act.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const requester = requesters.find((item) => item.id === requesterId);
            if (!requester) {
              setError("Pick who raised the ticket.");
              return;
            }
            const result = createSupportTicket({
              subject,
              category,
              priority,
              requester: requester.name,
              requesterKind: requester.kind,
              requesterId: requester.id,
              channel,
              detail,
              ...(linkedRef.trim() ? { linkedRef } : {}),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(
              `${result.id} logged · ${requester.name} · due ${formatDate(dueOnFor(priority))}`,
            );
          }}
        >
          <Field label="Subject">
            <Input
              value={subject}
              maxLength={80}
              placeholder="Brake pedal feels soft on AGL 4524"
              onChange={(event) => setSubject(event.target.value)}
            />
          </Field>
          <Field label="Raised by">
            <Choice
              label="Raised by"
              value={requesterId}
              onChange={setRequesterId}
              options={[
                { value: "", label: "Choose a driver, client, or partner" },
                ...requesters.map((requester) => ({
                  value: requester.id,
                  label: `${requester.name} · ${requester.kind}`,
                })),
              ]}
            />
          </Field>
          <Field label="Category">
            <Choice
              label="Category"
              value={category}
              onChange={(value) => setCategory(value as TicketCategory)}
              options={ticketCategories.map((item) => ({ value: item, label: item }))}
            />
          </Field>
          <Field label="Priority" hint="Urgent is 1 day, high 2, normal 4, low 7.">
            <Choice
              label="Priority"
              value={priority}
              onChange={(value) => setPriority(value as TicketPriority)}
              options={ticketPriorities.map((item) => ({
                value: item,
                label: item.charAt(0).toUpperCase() + item.slice(1),
              }))}
            />
          </Field>
          <Field label="Channel">
            <Choice
              label="Channel"
              value={channel}
              onChange={(value) => setChannel(value as TicketChannel)}
              options={ticketChannels.map((item) => ({ value: item, label: item }))}
            />
          </Field>
          <Field label="Linked record" hint="Optional plate, hire, or invoice reference.">
            <Input
              value={linkedRef}
              maxLength={30}
              placeholder="AGL 4524"
              onChange={(event) => setLinkedRef(event.target.value)}
            />
          </Field>
          <Field label="Detail">
            <Textarea
              value={detail}
              maxLength={400}
              placeholder="What happened, what was promised, and what is blocked."
              onChange={(event) => setDetail(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <Ticket />
            Open ticket
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
