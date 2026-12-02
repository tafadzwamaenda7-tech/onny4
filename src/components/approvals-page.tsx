import { useState } from "react";
import { Banknote, CalendarClock, Check, CircleAlert, ClipboardCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { AttachmentLink } from "@/components/evidence-picker";
import { Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import {
  CashoutApprovalsPanel,
  VerificationApprovalsPanel,
  type RideNotify,
} from "@/components/ride-ops";
import { money } from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";

function formatDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function formatRange(from: string, to: string) {
  return from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;
}

type DeclineTarget = { kind: "leave" | "cash"; id: string; name: string } | null;
type Feedback = { tone: "success" | "warn"; text: string } | null;

export function ApprovalsPage() {
  const {
    arrests,
    leaveRequests,
    cashRecords,
    drivers,
    vehicles,
    activeRole,
    decideTicket,
    decideLeave,
    confirmCashHandIn,
    disputeCashHandIn,
  } = useDriverState();
  const canTickets = can(activeRole, "tickets.decide");
  const canLeave = can(activeRole, "leave.decide");
  const canCash = can(activeRole, "cash.bank");
  const canManageDocs = can(activeRole, "driverdocs.manage");
  const allowed = canTickets || canLeave || canCash || canManageDocs;

  const [feedback, setFeedback] = useState<Feedback>(null);
  const [declining, setDeclining] = useState<DeclineTarget>(null);
  const [reason, setReason] = useState("");

  const notify: RideNotify = (tone, text) => setFeedback({ tone, text });

  const tickets = canTickets ? arrests.filter((record) => record.approval === "pending") : [];
  const leave = canLeave ? leaveRequests.filter((request) => request.status === "pending") : [];
  const awaiting = canCash
    ? cashRecords.filter((record) => record.status === "pending" || record.status === "overdue")
    : [];
  const disputed = canCash ? cashRecords.filter((record) => record.status === "disputed") : [];
  const cashQueue = [...disputed, ...awaiting];
  const cashValue = cashQueue.reduce((total, record) => total + record.amount, 0);
  const ticketValue = tickets.reduce((total, record) => total + record.fine, 0);
  const leaveDays = leave.reduce((total, request) => total + request.days, 0);
  const waiting = tickets.length + leave.length + cashQueue.length;

  function applyResult(result: { ok: boolean; error?: string }, successText: string) {
    setFeedback(
      result.ok
        ? { tone: "success", text: successText }
        : {
            tone: "warn",
            text:
              result.error?.trim() ||
              "That decision could not be saved. Check the queue and try again.",
          },
    );
  }

  function decideLeaveRow(id: string, decision: "approved" | "declined") {
    applyResult(decideLeave(id, decision), `Leave ${decision}.`);
  }

  function confirmCash(id: string, name: string) {
    applyResult(
      confirmCashHandIn(id),
      `${name} hand-in confirmed and banked to the company account.`,
    );
  }

  function confirmDecline() {
    if (!declining) return;
    const result =
      declining.kind === "leave"
        ? decideLeave(declining.id, "declined", reason)
        : disputeCashHandIn(declining.id, reason);
    if (result.ok) {
      setFeedback({
        tone: "success",
        text:
          declining.kind === "leave"
            ? `Leave declined for ${declining.name}.`
            : `Hand-in disputed for ${declining.name}. The driver will see your reason.`,
      });
      setDeclining(null);
      setReason("");
    } else {
      setFeedback({
        tone: "warn",
        text: result.error?.trim() || "The decline could not be saved. Check the reason and retry.",
      });
    }
  }

  function decideTicketRow(id: string, decision: "approved" | "declined", label: string) {
    applyResult(decideTicket(id, decision), `Ticket ${decision} · ${label}.`);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Approvals"
        title="Approvals"
        description="Tickets, leave, and cash hand-ins waiting for your decision."
        action={
          <Tag tone={waiting ? "warn" : "success"}>
            {waiting ? `${waiting} waiting` : "Queue clear"}
          </Tag>
        }
      />

      {!allowed && (
        <Notice tone="warn">
          <CircleAlert />
          Approvals belong to the owner, admin, manager, and accounting accounts.
        </Notice>
      )}

      {feedback && (
        <Notice tone={feedback.tone}>
          {feedback.tone === "success" ? <Check /> : <CircleAlert />}
          {feedback.text}
        </Notice>
      )}

      {allowed && (
        <>
          <div className="recon-strip">
            <div>
              <span>Waiting</span>
              <strong className={waiting ? "warn" : undefined}>{String(waiting)}</strong>{" "}
              <small>Items in your queues</small>
            </div>
            {canTickets && (
              <div>
                <span>Tickets</span>
                <strong>{String(tickets.length)}</strong>{" "}
                <small>{money(ticketValue)} in fines</small>
              </div>
            )}
            {canLeave && (
              <div>
                <span>Leave</span>
                <strong>{String(leave.length)}</strong>{" "}
                <small>
                  {leaveDays} {leaveDays === 1 ? "day" : "days"} requested
                </small>
              </div>
            )}
            {canCash && (
              <div>
                <span>Cash to review</span>
                <strong className={cashValue ? "warn" : undefined}>{money(cashValue)}</strong>{" "}
                <small>
                  {cashQueue.length} hand-in{cashQueue.length === 1 ? "" : "s"} · {disputed.length}{" "}
                  disputed
                </small>
              </div>
            )}
          </div>

          <div className="ops-grid two wide-left">
            {canTickets && (
              <Panel
                title="Police & council tickets"
                subtitle="Owner or manager decides. Approve posts the fine; decline closes the ticket."
                action={
                  <Tag tone={tickets.length ? "warn" : "success"}>{tickets.length} pending</Tag>
                }
              >
                {tickets.length ? (
                  <div className="record-list">
                    {tickets.map((record) => {
                      const vehicle = vehicles.find((item) => item.id === record.vehicleId);
                      const driver = drivers.find((item) => item.id === record.driverId);
                      return (
                        <div className="record-row" key={record.id}>
                          <span>
                            <strong>
                              {vehicle?.plate ?? record.vehicleId} · {record.offence}
                            </strong>{" "}
                            <small>
                              {record.authority} {record.reference} · {formatDay(record.date)} ·{" "}
                              {driver?.name ?? record.driverId}
                            </small>
                          </span>
                          <div className="approval-actions">
                            <strong className="ledger-amount">{money(record.fine)}</strong>
                            <Button
                              size="sm"
                              aria-label={`Approve ticket ${record.reference}`}
                              onClick={() =>
                                decideTicketRow(record.id, "approved", record.reference)
                              }
                            >
                              <Check />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label={`Decline ticket ${record.reference}`}
                              onClick={() =>
                                decideTicketRow(record.id, "declined", record.reference)
                              }
                            >
                              <X />
                              Decline
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state compact">
                    <ClipboardCheck />
                    <h3>Nothing needs action</h3>
                    <p>No tickets are waiting. Drivers post them from their vehicle file.</p>
                  </div>
                )}
              </Panel>
            )}

            {canLeave && (
              <Panel
                title="Leave requests"
                subtitle="Owner or manager decides. Approve clears the roster; decline returns the days."
                action={<Tag tone={leave.length ? "warn" : "success"}>{leave.length} pending</Tag>}
              >
                {leave.length ? (
                  <div className="record-list">
                    {leave.map((request) => {
                      const driver = drivers.find((item) => item.id === request.driverId);
                      return (
                        <div className="record-row" key={request.id}>
                          <span>
                            <strong>
                              {driver?.name ?? request.driverId} · {request.kind}
                            </strong>{" "}
                            <small>
                              {formatRange(request.from, request.to)} · {request.days}{" "}
                              {request.days === 1 ? "day" : "days"}
                            </small>
                            <small>{request.reason}</small>
                          </span>
                          <div className="approval-actions">
                            <Button
                              size="sm"
                              aria-label={`Approve ${request.kind} leave for ${driver?.name ?? request.driverId}`}
                              onClick={() => decideLeaveRow(request.id, "approved")}
                            >
                              <Check />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label={`Decline ${request.kind} leave for ${driver?.name ?? request.driverId}`}
                              onClick={() => {
                                setFeedback(null);
                                setDeclining({
                                  kind: "leave",
                                  id: request.id,
                                  name: driver?.name ?? request.driverId,
                                });
                                setReason("");
                              }}
                            >
                              <X />
                              Decline
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state compact">
                    <CalendarClock />
                    <h3>Nothing needs action</h3>
                    <p>No leave requests are waiting. New requests appear here for decision.</p>
                  </div>
                )}
              </Panel>
            )}
          </div>

          {canCash && (
            <Panel
              title="Cash hand-ins"
              subtitle="Accounting decides. Confirm banks the cash; dispute keeps it outstanding with a reason for the driver."
              action={
                <Tag tone={disputed.length ? "danger" : cashQueue.length ? "warn" : "success"}>
                  {cashQueue.length} to review
                </Tag>
              }
            >
              {cashQueue.length ? (
                <div className="chunk-groups">
                  {disputed.length > 0 && (
                    <div className="chunk-group">
                      <div className="chunk-head">
                        <h3>Disputed</h3>
                        <span className="group-count">{disputed.length}</span>
                      </div>
                      <div className="record-list">
                        {disputed.map((record) => {
                          const driver = drivers.find((item) => item.id === record.driverId);
                          return (
                            <div className="cash-row disputed" key={record.id}>
                              <span className="cash-state disputed">
                                <CircleAlert />
                              </span>
                              <span className="cash-copy">
                                <strong>{driver?.name ?? record.driverId}</strong>{" "}
                                <small>
                                  {record.id} · {record.reference} · {formatDay(record.date)} ·{" "}
                                  {record.recordedBy}
                                </small>
                                {record.disputeNote && (
                                  <small className="cash-dispute">
                                    Disputed · {record.disputeNote}
                                  </small>
                                )}
                                {record.photo && (
                                  <AttachmentLink
                                    value={record.photo}
                                    name={record.photoName}
                                    label="Cash proof"
                                  />
                                )}
                              </span>
                              <span className="cash-amount">
                                <strong className="ledger-amount">{money(record.amount)}</strong>{" "}
                                <small>Disputed</small>
                              </span>
                              <Button
                                size="sm"
                                aria-label={`Confirm disputed hand-in from ${driver?.name ?? record.driverId}`}
                                onClick={() =>
                                  confirmCash(record.id, driver?.name ?? record.driverId)
                                }
                              >
                                <Check />
                                Confirm & settle
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="chunk-group">
                    <div className="chunk-head">
                      <h3>Awaiting confirmation</h3>
                      <span className="group-count">{awaiting.length}</span>
                    </div>
                    {awaiting.length ? (
                      <div className="record-list">
                        {awaiting.map((record) => {
                          const driver = drivers.find((item) => item.id === record.driverId);
                          return (
                            <div className={`cash-row ${record.status}`} key={record.id}>
                              <span className={`cash-state ${record.status}`}>
                                {record.status === "overdue" ? <CircleAlert /> : <Banknote />}
                              </span>
                              <span className="cash-copy">
                                <strong>{driver?.name ?? record.driverId}</strong>{" "}
                                <small>
                                  {record.id} · {record.source} · {formatDay(record.date)} ·{" "}
                                  {record.recordedBy}
                                </small>
                                {record.photo && (
                                  <AttachmentLink
                                    value={record.photo}
                                    name={record.photoName}
                                    label="Cash proof"
                                  />
                                )}
                              </span>
                              <span className="cash-amount">
                                <strong className="ledger-amount">{money(record.amount)}</strong>
                                {record.status === "overdue" ? (
                                  <Tag tone="danger">overdue</Tag>
                                ) : (
                                  <small>Awaiting</small>
                                )}
                              </span>
                              <div className="approval-actions">
                                <Button
                                  size="sm"
                                  aria-label={`Confirm hand-in from ${driver?.name ?? record.driverId}`}
                                  onClick={() =>
                                    confirmCash(record.id, driver?.name ?? record.driverId)
                                  }
                                >
                                  <Check />
                                  Confirm
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  aria-label={`Dispute hand-in from ${driver?.name ?? record.driverId}`}
                                  onClick={() => {
                                    setFeedback(null);
                                    setDeclining({
                                      kind: "cash",
                                      id: record.id,
                                      name: driver?.name ?? record.driverId,
                                    });
                                    setReason("");
                                  }}
                                >
                                  <X />
                                  Dispute
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="empty-state compact">
                        <Banknote />
                        <h3>Nothing needs action</h3>
                        <p>Every hand-in has been confirmed.</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="empty-state compact">
                  <Banknote />
                  <h3>Nothing needs action</h3>
                  <p>No hand-ins are waiting. New cash arrives here when a driver records it.</p>
                </div>
              )}
            </Panel>
          )}

          {!canTickets && !canLeave && canCash && (
            <p className="muted-copy">
              Ticket and leave decisions belong to the owner, admin, or manager.
            </p>
          )}

          {canCash && <CashoutApprovalsPanel notify={notify} />}

          {canManageDocs && <VerificationApprovalsPanel notify={notify} />}
        </>
      )}

      <Dialog open={declining !== null} onOpenChange={(value) => !value && setDeclining(null)}>
        <DialogContent>
          <DialogTitle>
            {declining?.kind === "leave" ? "Decline leave" : "Dispute cash hand-in"}
          </DialogTitle>
          <DialogDescription>
            {declining?.kind === "leave"
              ? `Tell ${declining.name} why the request cannot be approved.`
              : `Tell ${declining?.name ?? "the driver"} what does not match the cash count.`}
          </DialogDescription>
          <Textarea
            aria-label="Reason"
            value={reason}
            placeholder={
              declining?.kind === "leave"
                ? "Cover is already on the roster for those dates…"
                : "Hand-in is $10 short of the fares written up…"
            }
            onChange={(event) => setReason(event.target.value)}
          />
          {feedback?.tone === "warn" && declining && <p className="form-error">{feedback.text}</p>}
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setDeclining(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={!reason.trim()} onClick={confirmDecline}>
              {declining?.kind === "leave" ? <X /> : <CircleAlert />}
              {declining?.kind === "leave" ? "Decline leave" : "Dispute hand-in"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DriverShell>
  );
}
