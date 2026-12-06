import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Banknote,
  CalendarClock,
  Check,
  CircleAlert,
  ClipboardCheck,
  LockKeyhole,
  PenLine,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { awaitingTier2, needsTier2, policyLabel, tier2Summary } from "@/lib/approvals";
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
type SignTarget = { id: string; name: string; amount: number } | null;
type Feedback = { tone: "success" | "warn"; text: string } | null;

export function ApprovalsPage() {
  const {
    profile,
    settings,
    arrests,
    leaveRequests,
    cashRecords,
    drivers,
    vehicles,
    activeRole,
    decideTicket,
    decideLeave,
    confirmCashHandIn,
    signOffCashHandIn,
    disputeCashHandIn,
  } = useDriverState();
  const canTickets = can(activeRole, "tickets.decide");
  const canLeave = can(activeRole, "leave.decide");
  const canCash = can(activeRole, "cash.bank");
  const canSignOff = can(activeRole, "cash.signoff");
  const canManageDocs = can(activeRole, "driverdocs.manage");
  const allowed = canTickets || canLeave || canCash || canManageDocs;

  const [feedback, setFeedback] = useState<Feedback>(null);
  const [declining, setDeclining] = useState<DeclineTarget>(null);
  const [signing, setSigning] = useState<SignTarget>(null);
  const [signature, setSignature] = useState("");
  const [signError, setSignError] = useState("");
  const [reason, setReason] = useState("");

  const notify: RideNotify = (tone, text) => setFeedback({ tone, text });

  const tickets = canTickets ? arrests.filter((record) => record.approval === "pending") : [];
  const leave = canLeave ? leaveRequests.filter((request) => request.status === "pending") : [];
  const awaiting = canCash
    ? cashRecords.filter((record) => record.status === "pending" || record.status === "overdue")
    : [];
  const disputed = canCash ? cashRecords.filter((record) => record.status === "disputed") : [];
  const awaitingVisible = canSignOff
    ? awaiting.filter((record) => !awaitingTier2(record))
    : awaiting;
  const cashQueue = [...disputed, ...awaiting];
  const cashValue = cashQueue.reduce((total, record) => total + record.amount, 0);
  const tier2 = canCash ? tier2Summary(cashRecords) : { count: 0, total: 0, records: [] };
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

  function confirmCash(id: string, name: string, amount: number) {
    const tier2Needed = needsTier2(settings.approvals, amount);
    applyResult(
      confirmCashHandIn(id),
      tier2Needed
        ? `${name}'s cash was counted. It is held for an owner or admin Tier-2 signature.`
        : `${name} hand-in confirmed and banked to the company account.`,
    );
  }

  function openSignOff(id: string, name: string, amount: number) {
    setFeedback(null);
    setSignature("");
    setSignError("");
    setSigning({ id, name, amount });
  }

  function submitSignOff() {
    if (!signing) return;
    const result = signOffCashHandIn(signing.id, signature);
    if (!result.ok) {
      setSignError(result.error);
      return;
    }
    setFeedback({
      tone: "success",
      text: `${signing.name}'s ${money(signing.amount)} hand-in signed off and banked. Tier-2 approval is complete.`,
    });
    setSigning(null);
    setSignature("");
    setSignError("");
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
          <div className="approval-policy">
            <span className="approval-policy-icon">
              <ShieldCheck />
            </span>
            <div className="approval-policy-copy">
              <strong>Corporate approval policy</strong>
              <p>{policyLabel(settings.approvals)}</p>
            </div>
            <Tag tone={settings.approvals.signatureRequired ? "accent" : "neutral"}>
              {settings.approvals.signatureRequired
                ? `Tier-2 · ${money(settings.approvals.tier2Threshold)}+`
                : "Single approval"}
            </Tag>
            {canSignOff && (
              <Button size="sm" variant="ghost" asChild>
                <Link to="/settings">
                  <PenLine />
                  Edit policy
                </Link>
              </Button>
            )}
          </div>

          {canSignOff && (
            <Panel
              title="Tier-2 sign-off"
              subtitle="High-value hand-ins counted by the team that need an owner or admin signature before they bank"
              action={
                <Tag tone={tier2.count ? "warn" : "success"}>
                  {tier2.count ? `${tier2.count} waiting · ${money(tier2.total)}` : "Signed"}
                </Tag>
              }
            >
              {tier2.count ? (
                <div className="record-list">
                  {tier2.records.map((record) => {
                    const driver = drivers.find((item) => item.id === record.driverId);
                    const name = driver?.name ?? record.driverId;
                    return (
                      <div className="cash-row tier2" key={record.id}>
                        <span className="cash-state pending">
                          <LockKeyhole />
                        </span>
                        <span className="cash-copy">
                          <strong>{name}</strong>{" "}
                          <small>
                            {record.id} · {record.reference}
                          </small>
                          <small>
                            Counted by {record.firstApprovedBy ?? record.recordedBy}
                            {record.firstApprovedOn
                              ? ` · ${formatDay(record.firstApprovedOn)}`
                              : ""}{" "}
                            · signature required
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
                          <Tag tone="warn">Tier-2</Tag>
                        </span>
                        <Button
                          size="sm"
                          onClick={() => openSignOff(record.id, name, record.amount)}
                        >
                          <PenLine />
                          Sign off
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state compact">
                  <ShieldCheck />
                  <h3>No signatures waiting</h3>
                  <p>
                    Hand-ins of {money(settings.approvals.tier2Threshold)} or more appear here after
                    the first count.
                  </p>
                </div>
              )}
            </Panel>
          )}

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
                  disputed{tier2.count ? ` · ${tier2.count} need signature` : ""}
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
                          const name = driver?.name ?? record.driverId;
                          const tier2Needed = needsTier2(settings.approvals, record.amount);
                          return (
                            <div className="cash-row disputed" key={record.id}>
                              <span className="cash-state disputed">
                                <CircleAlert />
                              </span>
                              <span className="cash-copy">
                                <strong>{name}</strong>{" "}
                                <small>
                                  {record.id} · {record.reference} · {formatDay(record.date)} ·{" "}
                                  {record.recordedBy}
                                </small>
                                {record.disputeNote && (
                                  <small className="cash-dispute">
                                    Disputed · {record.disputeNote}
                                  </small>
                                )}
                                {tier2Needed && (
                                  <small className="cash-tier-note">
                                    <LockKeyhole /> Count first, then an owner or admin signs.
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
                                aria-label={`Confirm disputed hand-in from ${name}`}
                                onClick={() => confirmCash(record.id, name, record.amount)}
                              >
                                <Check />
                                {tier2Needed ? "Count cash" : "Confirm & settle"}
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
                      <span className="group-count">{awaitingVisible.length}</span>
                    </div>
                    {awaitingVisible.length ? (
                      <div className="record-list">
                        {awaitingVisible.map((record) => {
                          const driver = drivers.find((item) => item.id === record.driverId);
                          const name = driver?.name ?? record.driverId;
                          const tier2Needed = needsTier2(settings.approvals, record.amount);
                          const held = awaitingTier2(record);
                          return (
                            <div className={`cash-row ${record.status}`} key={record.id}>
                              <span className={`cash-state ${record.status}`}>
                                {record.status === "overdue" ? <CircleAlert /> : <Banknote />}
                              </span>
                              <span className="cash-copy">
                                <strong>{name}</strong>{" "}
                                <small>
                                  {record.id} · {record.source} · {formatDay(record.date)} ·{" "}
                                  {record.recordedBy}
                                </small>
                                {held && (
                                  <small className="cash-tier-note">
                                    <LockKeyhole /> Counted by{" "}
                                    {record.firstApprovedBy ?? "the team"} · waiting for an owner or
                                    admin signature
                                  </small>
                                )}
                                {!held && tier2Needed && (
                                  <small className="cash-tier-note">
                                    <LockKeyhole /> Tier-2 signature required after counting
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
                                <strong className="ledger-amount">{money(record.amount)}</strong>
                                {record.status === "overdue" ? (
                                  <Tag tone="danger">overdue</Tag>
                                ) : (
                                  <small>Awaiting</small>
                                )}
                              </span>
                              {held ? (
                                <Tag tone="warn">With owner/admin</Tag>
                              ) : (
                                <div className="approval-actions">
                                  <Button
                                    size="sm"
                                    aria-label={`Confirm hand-in from ${name}`}
                                    onClick={() => confirmCash(record.id, name, record.amount)}
                                  >
                                    <Check />
                                    {tier2Needed ? "Count cash" : "Confirm"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    aria-label={`Dispute hand-in from ${name}`}
                                    onClick={() => {
                                      setFeedback(null);
                                      setDeclining({
                                        kind: "cash",
                                        id: record.id,
                                        name,
                                      });
                                      setReason("");
                                    }}
                                  >
                                    <X />
                                    Dispute
                                  </Button>
                                </div>
                              )}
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
      <Dialog
        open={signing !== null}
        onOpenChange={(value) => {
          if (!value) {
            setSigning(null);
            setSignature("");
            setSignError("");
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Tier-2 signature</DialogTitle>
          <DialogDescription>
            {signing
              ? `Sign off ${signing.name}'s ${money(signing.amount)} cash hand-in. The signed amount is banked immediately and written to the audit trail.`
              : ""}
          </DialogDescription>
          <div className="tier-signature">
            <span className="tier-signature-seal">
              <ShieldCheck />
            </span>
            <div>
              <strong>Corporate approval · Tier-2</strong>
              <p>
                Type your full name to sign. Owner and admin accounts carry this authority; manager
                and accounting accounts cannot.
              </p>
            </div>
          </div>
          <Input
            aria-label="Signature"
            placeholder={profile.name}
            value={signature}
            maxLength={80}
            onChange={(event) => {
              setSignature(event.target.value);
              setSignError("");
            }}
          />
          <small className="muted-copy">
            Must match the signed-in name: <strong>{profile.name}</strong>
          </small>
          {signError && <p className="form-error">{signError}</p>}
          <div className="dialog-actions">
            <Button
              variant="outline"
              onClick={() => {
                setSigning(null);
                setSignature("");
                setSignError("");
              }}
            >
              Cancel
            </Button>
            <Button disabled={!signature.trim()} onClick={submitSignOff}>
              <PenLine />
              Sign & bank
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DriverShell>
  );
}
