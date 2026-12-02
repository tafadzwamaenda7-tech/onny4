import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileWarning,
  Siren,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { AttachmentLink, EvidencePicker } from "@/components/evidence-picker";
import { Choice, Field, Metric, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import {
  leaveDays,
  SAMPLE_TODAY,
  type Incident,
  type IncidentKind,
  type LeaveKind,
  type RosterShift,
  type RosterStatus,
  type SosAlert,
} from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";
import { dispatchEntry } from "@/lib/workflow-links";

const leaveKinds: LeaveKind[] = ["Annual", "Sick", "Compassionate", "Unpaid"];
const incidentKinds: IncidentKind[] = [
  "Collision",
  "Breakdown",
  "Theft",
  "Assault",
  "Near miss",
  "Other",
];

const shiftStatusLabel: Record<RosterStatus, string> = {
  active: "On shift",
  scheduled: "Scheduled",
  completed: "Completed",
  missed: "Missed",
};

const shiftStatusTone: Record<RosterStatus, "success" | "info" | "neutral" | "danger"> = {
  active: "success",
  scheduled: "info",
  completed: "neutral",
  missed: "danger",
};

function formatDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function formatRange(from: string, to: string) {
  return from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;
}

function ShiftDialog({ onClose }: { onClose: (message: string) => void }) {
  const { drivers, vehicles, scheduleShift } = useDriverState();
  const roster = drivers.filter((driver) => driver.status !== "invited");
  const [driverId, setDriverId] = useState(roster[0]?.id ?? "");
  const [date, setDate] = useState(SAMPLE_TODAY);
  const [start, setStart] = useState("06:00");
  const [end, setEnd] = useState("18:00");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const driver = drivers.find((item) => item.id === driverId);
  const vehicle = vehicles.find((item) => item.driverId === driverId);

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Schedule a shift</DialogTitle>
        <DialogDescription>
          Roster the driver and their vehicle. Drivers clock in and out from their own app.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = scheduleShift({
              driverId,
              date,
              start,
              end,
              vehicleId: vehicle?.id ?? null,
              ...(note.trim() ? { note } : {}),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(`${driver?.name ?? "Driver"} rostered ${formatDay(date)} · ${start}–${end}.`);
          }}
        >
          <Field label="Driver">
            <Choice
              label="Driver"
              value={driverId}
              onChange={setDriverId}
              options={roster.map((item) => ({
                value: item.id,
                label: `${item.name} · ${item.vehicle}`,
              }))}
            />
          </Field>
          <div className="ops-form-row">
            <Field label="Date">
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
            <Field label="Start">
              <Input type="time" value={start} onChange={(event) => setStart(event.target.value)} />
            </Field>
            <Field label="End">
              <Input type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
            </Field>
          </div>
          <Field
            label="Vehicle"
            {...(vehicle ? { hint: `${vehicle.plate} · assigned to this driver` } : {})}
          >
            <Input value={vehicle?.plate ?? "No vehicle linked"} readOnly />
          </Field>
          <Field label="Note">
            <Input
              value={note}
              maxLength={90}
              placeholder="Airport run, handover at 17:45…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button type="submit">
              <CalendarPlus />
              Add to roster
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LeaveDialog({
  lockedDriverId,
  onClose,
}: {
  lockedDriverId?: string;
  onClose: (message: string) => void;
}) {
  const { drivers, requestLeave } = useDriverState();
  const roster = drivers.filter((driver) => driver.status !== "invited");
  const [driverId, setDriverId] = useState(lockedDriverId ?? roster[0]?.id ?? "");
  const [kind, setKind] = useState<LeaveKind>("Annual");
  const [from, setFrom] = useState(SAMPLE_TODAY);
  const [to, setTo] = useState(SAMPLE_TODAY);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const driver = drivers.find((item) => item.id === driverId);
  const days = leaveDays(from, to);

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Log leave</DialogTitle>
        <DialogDescription>
          Leave stays pending until the owner or a manager decides. Approved leave is visible to
          dispatch.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = requestLeave({ driverId, kind, from, to, reason });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(
              `${driver?.name ?? "Driver"} · ${kind} leave filed for ${days} ${days === 1 ? "day" : "days"}.`,
            );
          }}
        >
          {!lockedDriverId && (
            <Field label="Driver">
              <Choice
                label="Driver"
                value={driverId}
                onChange={setDriverId}
                options={roster.map((item) => ({
                  value: item.id,
                  label: `${item.name} · ${item.vehicle}`,
                }))}
              />
            </Field>
          )}
          <Field label="Leave type">
            <Choice
              label="Leave type"
              value={kind}
              onChange={(value) => setKind(value as LeaveKind)}
              options={leaveKinds.map((item) => ({ value: item, label: item }))}
            />
          </Field>
          <div className="ops-form-row">
            <Field label="From">
              <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
            </Field>
            <Field label="To">
              <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
            </Field>
          </div>
          {days > 0 && (
            <p className="muted-copy">
              {days} {days === 1 ? "day" : "days"} requested.
            </p>
          )}
          <Field label="Reason">
            <Textarea
              value={reason}
              rows={3}
              maxLength={180}
              placeholder="Family event, medical note, travel…"
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button type="submit">
              <CalendarClock />
              File request
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function IncidentDialog({
  driverId,
  vehicleId,
  lockedDriverId,
  onClose,
}: {
  driverId: string;
  vehicleId?: string;
  lockedDriverId?: string;
  onClose: (message: string) => void;
}) {
  const { drivers, vehicles, reportIncident } = useDriverState();
  const roster = drivers.filter((driver) => driver.status !== "invited");
  const [ownerId, setOwnerId] = useState(lockedDriverId ?? driverId);
  const vehicleOptions = lockedDriverId
    ? vehicles.filter((item) => item.driverId === lockedDriverId)
    : vehicles;
  const [targetVehicle, setTargetVehicle] = useState(
    vehicleId ?? vehicles.find((item) => item.driverId === ownerId)?.id ?? vehicles[0]?.id ?? "",
  );
  const [kind, setKind] = useState<IncidentKind>("Collision");
  const [severity, setSeverity] = useState<Incident["severity"]>("medium");
  const [occurredOn, setOccurredOn] = useState(SAMPLE_TODAY);
  const [location, setLocation] = useState("");
  const [detail, setDetail] = useState("");
  const [policeCase, setPoliceCase] = useState("");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Report an incident</DialogTitle>
        <DialogDescription>
          Collisions, breakdowns, theft, and near misses land on the safety log for follow-up.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = reportIncident({
              driverId: ownerId,
              vehicleId: targetVehicle,
              kind,
              severity,
              occurredOn,
              location,
              detail,
              ...(policeCase.trim() ? { policeCase } : {}),
              ...(photo ? { photo } : {}),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(`${kind} reported · dispatch and management notified.`);
          }}
        >
          <div className="ops-form-row">
            {!lockedDriverId && (
              <Field label="Driver">
                <Choice
                  label="Driver"
                  value={ownerId}
                  onChange={(value) => {
                    setOwnerId(value);
                    const vehicle = vehicles.find((item) => item.driverId === value);
                    if (vehicle) setTargetVehicle(vehicle.id);
                  }}
                  options={roster.map((item) => ({
                    value: item.id,
                    label: `${item.name} · ${item.vehicle}`,
                  }))}
                />
              </Field>
            )}
            <Field label="Vehicle">
              <Choice
                label="Vehicle"
                value={targetVehicle}
                onChange={setTargetVehicle}
                options={vehicleOptions.map((item) => ({
                  value: item.id,
                  label: `${item.plate} · ${item.colour}`,
                }))}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Type">
              <Choice
                label="Type"
                value={kind}
                onChange={(value) => setKind(value as IncidentKind)}
                options={incidentKinds.map((item) => ({ value: item, label: item }))}
              />
            </Field>
            <Field label="Severity">
              <Choice
                label="Severity"
                value={severity}
                onChange={(value) => setSeverity(value as Incident["severity"])}
                options={[
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                ]}
              />
            </Field>
            <Field label="Date">
              <Input
                type="date"
                value={occurredOn}
                onChange={(event) => setOccurredOn(event.target.value)}
              />
            </Field>
          </div>
          <Field label="Where it happened">
            <Input
              value={location}
              maxLength={90}
              placeholder="Road, suburb, landmark"
              onChange={(event) => setLocation(event.target.value)}
            />
          </Field>
          <Field label="What happened">
            <Textarea
              value={detail}
              rows={4}
              maxLength={400}
              placeholder="Sequence of events, injuries, third parties, police attendance…"
              onChange={(event) => setDetail(event.target.value)}
            />
          </Field>
          <Field label="Police case number" hint="Optional · ZRP case reference">
            <Input
              value={policeCase}
              maxLength={40}
              placeholder="CR-…"
              onChange={(event) => setPoliceCase(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Shoot the damage, scene, or paperwork with the camera."
          />
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button type="submit" variant="destructive">
              <FileWarning />
              Log incident
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResolutionDialog({
  title,
  description,
  label,
  placeholder,
  action,
  onClose,
  onSubmit,
}: {
  title: string;
  description: string;
  label: string;
  placeholder: string;
  action: string;
  onClose: () => void;
  onSubmit: (text: string) => string | undefined;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const failure = onSubmit(text);
            if (failure) {
              setError(failure);
              return;
            }
            onClose();
          }}
        >
          <Field label={label}>
            <Textarea
              value={text}
              rows={4}
              maxLength={240}
              placeholder={placeholder}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button type="submit">
              <ClipboardCheck />
              {action}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SosBanner({
  alerts,
  canRespond,
  onResolve,
  onNotice,
}: {
  alerts: SosAlert[];
  canRespond: boolean;
  onResolve: (alert: SosAlert) => void;
  onNotice: (message: string) => void;
}) {
  const { drivers, vehicles, acknowledgeSos } = useDriverState();
  if (!alerts.length) return null;

  return (
    <Panel
      title="Live SOS — respond now"
      subtitle="Acknowledge the driver first, then stand down when they are safe"
      action={<Tag tone="danger">{alerts.length} live</Tag>}
      className="sos-panel"
    >
      <Notice tone="warn">
        <Siren />
        Emergency alert{alerts.length === 1 ? "" : "s"} on the road. Respond before other roster
        work.
      </Notice>
      <div className="mini-record-list">
        {alerts.map((alert) => {
          const driver = drivers.find((item) => item.id === alert.driverId);
          const vehicle = vehicles.find((item) => item.id === alert.vehicleId);
          return (
            <div className="mini-record-row sos-row" key={alert.id}>
              <span>
                <strong>
                  {alert.status === "active" ? "Acknowledge" : "Resolve"} SOS ·{" "}
                  {driver?.name ?? alert.driverId}
                </strong>{" "}
                <small>
                  Vehicle: {vehicle?.plate ?? "No vehicle"} · {alert.raisedAt} · {alert.location}
                </small>
                {alert.note && <small>{alert.note}</small>}
                {alert.acknowledgedBy && <small>Acknowledged by {alert.acknowledgedBy}</small>}
              </span>
              <span className="chunk-head-actions">
                <Tag tone={alert.status === "active" ? "danger" : "warn"}>
                  {alert.status === "active" ? "Unanswered" : "Responding"}
                </Tag>
                {canRespond && alert.status === "active" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const result = acknowledgeSos(alert.id);
                      onNotice(
                        result.ok
                          ? `Acknowledged ${driver?.name ?? "driver"} · stay on the line.`
                          : result.error,
                      );
                    }}
                  >
                    <Siren />
                    Acknowledge
                  </Button>
                )}
                {canRespond && (
                  <Button size="sm" variant="destructive" onClick={() => onResolve(alert)}>
                    Resolve
                  </Button>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function RosterPage() {
  const {
    drivers,
    vehicles,
    rosterShifts,
    leaveRequests,
    incidents,
    sosAlerts,
    activeRole,
    setShiftStatus,
    decideLeave,
    acknowledgeIncident,
    resolveIncident,
    resolveSos,
  } = useDriverState();
  const [notice, setNotice] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const [loggingLeave, setLoggingLeave] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [declining, setDeclining] = useState<string | null>(null);
  const [resolvingIncident, setResolvingIncident] = useState<Incident | null>(null);
  const [resolvingSos, setResolvingSos] = useState<SosAlert | null>(null);

  const role = activeRole;
  const nextQueue = dispatchEntry(role);
  const canManageRoster = can(role, "roster.manage");
  const canClock = can(role, "roster.clock");
  const canDecide = can(role, "leave.decide");
  const canReport = can(role, "incidents.report");
  const canManageIncidents = can(role, "incidents.manage");
  const canRespondSos = can(role, "sos.respond");

  const today = rosterShifts
    .filter((shift) => shift.date === SAMPLE_TODAY)
    .sort((a, b) => a.start.localeCompare(b.start));
  const active = today.filter((shift) => shift.status === "active");
  const scheduled = today.filter((shift) => shift.status === "scheduled");
  const missed = today.filter((shift) => shift.status === "missed");
  const completed = today.filter((shift) => shift.status === "completed");
  const pendingLeave = leaveRequests.filter((request) => request.status === "pending");
  const decidedLeave = leaveRequests.filter((request) => request.status !== "pending");
  const liveSos = sosAlerts.filter((alert) => alert.status !== "resolved");
  const openIncidents = incidents.filter((incident) => incident.status !== "resolved");
  const resolvedIncidents = incidents.filter((incident) => incident.status === "resolved");

  function driverFor(shift: RosterShift) {
    return drivers.find((driver) => driver.id === shift.driverId);
  }

  function vehiclePlate(vehicleId: string | null) {
    return vehicles.find((vehicle) => vehicle.id === vehicleId)?.plate ?? "No vehicle";
  }

  function shiftRow(shift: RosterShift) {
    const driver = driverFor(shift);
    return (
      <div className="record-row" key={shift.id}>
        <span>
          <strong>
            {shift.status === "scheduled"
              ? "Start shift"
              : shift.status === "active"
                ? "Complete shift"
                : "Shift"}{" "}
            · {driver?.name ?? shift.driverId}
          </strong>{" "}
          <small>
            Owner: {driver?.name ?? shift.driverId} · {vehiclePlate(shift.vehicleId)} ·{" "}
            {shift.start}–{shift.end}
            {shift.clockIn ? ` · in ${shift.clockIn}` : ""}
            {shift.clockOut ? ` · out ${shift.clockOut}` : ""}
          </small>
          {shift.note && <small>{shift.note}</small>}
        </span>
        <Tag tone={shiftStatusTone[shift.status]}>{shiftStatusLabel[shift.status]}</Tag>
        <span className="chunk-head-actions">
          {canClock && shift.status === "scheduled" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const result = setShiftStatus(shift.id, "active");
                setNotice(result.ok ? `${driver?.name ?? "Driver"} clocked in.` : result.error);
              }}
            >
              <Clock3 />
              Start
            </Button>
          )}
          {canClock && shift.status === "active" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const result = setShiftStatus(shift.id, "completed");
                setNotice(result.ok ? `${driver?.name ?? "Driver"} clocked out.` : result.error);
              }}
            >
              <Check />
              Complete
            </Button>
          )}
          {canManageRoster && shift.status === "scheduled" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const result = setShiftStatus(shift.id, "missed");
                setNotice(
                  result.ok ? `Shift marked missed · ${driver?.name ?? "driver"}.` : result.error,
                );
              }}
            >
              <X />
              Missed
            </Button>
          )}
        </span>
      </div>
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="People operations"
        title="Roster & safety"
        description="Shifts, leave, road incidents, and SOS in one board — dispatch sees the same picture."
        action={
          <div className="chunk-head-actions">
            {canManageRoster && (
              <Button variant="outline" onClick={() => setScheduling(true)}>
                <CalendarPlus />
                Schedule shift
              </Button>
            )}
            {can(role, "leave.request") && (
              <Button variant="outline" onClick={() => setLoggingLeave(true)}>
                <CalendarClock />
                Log leave
              </Button>
            )}
          </div>
        }
      />

      {notice && (
        <Notice>
          <Check />
          {notice}
        </Notice>
      )}

      <div className="dispatch-strip">
        <span>
          <ClipboardCheck />
          {formatDay(SAMPLE_TODAY)} · {today.length} shifts
        </span>
        <span>
          <Clock3 />
          {active.length} on shift · {scheduled.length} to start
        </span>
        <span>
          <Siren />
          {pendingLeave.length + openIncidents.length + liveSos.length} exceptions
        </span>
        {nextQueue && (
          <Link to={nextQueue.to}>
            {nextQueue.label}
            <ChevronRight />
          </Link>
        )}
      </div>

      <div className="metric-grid">
        <Metric
          label="On shift now"
          value={`${active.length}/${today.length}`}
          caption="Drivers clocked in today"
          tone={active.length >= scheduled.length ? "success" : "warn"}
          icon={<Clock3 />}
        />
        <Metric
          label="Leave waiting"
          value={String(pendingLeave.length)}
          caption="Owner or manager decides"
          tone={pendingLeave.length ? "warn" : "success"}
          icon={<CalendarClock />}
        />
        <Metric
          label="Open safety"
          value={String(openIncidents.length)}
          caption="Incidents not yet closed"
          tone={openIncidents.length ? "danger" : "success"}
          icon={<FileWarning />}
        />
        <Metric
          label="Live SOS"
          value={String(liveSos.length)}
          caption="Emergency alerts on the road"
          tone={liveSos.length ? "danger" : "success"}
          icon={<Siren />}
        />
      </div>

      <SosBanner
        alerts={liveSos}
        canRespond={canRespondSos}
        onNotice={setNotice}
        onResolve={setResolvingSos}
      />

      <div className="ops-grid two wide-left">
        <Panel
          title="Today's roster"
          subtitle={`${formatDay(SAMPLE_TODAY)} · ${today.length} shifts`}
          action={
            <Tag tone={scheduled.length ? "info" : "success"}>{scheduled.length} to start</Tag>
          }
        >
          <div className="chunk-groups">
            {[
              { label: "On shift now", items: active },
              { label: "Still to start", items: scheduled },
              { label: "Missed handover", items: missed },
              { label: "Closed out", items: completed },
            ].map((group) =>
              group.items.length ? (
                <div className="chunk-group" key={group.label}>
                  <div className="chunk-head">
                    <h3>{group.label}</h3>
                    <span className="group-count">{group.items.length}</span>
                  </div>
                  <div className="record-list">{group.items.map(shiftRow)}</div>
                </div>
              ) : null,
            )}
            {!today.length && (
              <p className="muted-copy">
                No shifts on the roster for today. Schedule the first one.
              </p>
            )}
          </div>
        </Panel>

        <Panel
          title="Leave"
          subtitle="Pending requests wait for the owner or a manager"
          action={
            <Tag tone={pendingLeave.length ? "warn" : "success"}>{pendingLeave.length} pending</Tag>
          }
        >
          <div className="chunk-groups">
            <div className="chunk-group">
              <div className="chunk-head">
                <h3>Waiting</h3>
                <span className="group-count">{pendingLeave.length}</span>
              </div>
              <div className="record-list">
                {pendingLeave.map((request) => {
                  const driver = drivers.find((item) => item.id === request.driverId);
                  return (
                    <div className="record-row" key={request.id}>
                      <span>
                        <strong>
                          {canDecide ? "Decide leave" : "Leave request"} ·{" "}
                          {driver?.name ?? request.driverId}
                        </strong>{" "}
                        <small>
                          Owner: {driver?.name ?? request.driverId} · {request.kind} ·{" "}
                          {formatRange(request.from, request.to)} · {request.days}{" "}
                          {request.days === 1 ? "day" : "days"}
                        </small>
                        <small>{request.reason}</small>
                      </span>
                      <span className="chunk-head-actions">
                        {canDecide ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => {
                                const result = decideLeave(request.id, "approved");
                                setNotice(
                                  result.ok
                                    ? `Approved ${driver?.name ?? "driver"} · ${formatRange(request.from, request.to)}.`
                                    : result.error,
                                );
                              }}
                            >
                              <Check />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDeclining(request.id)}
                            >
                              <X />
                              Decline
                            </Button>
                          </>
                        ) : (
                          <Tag tone="warn">Waiting for owner</Tag>
                        )}
                      </span>
                    </div>
                  );
                })}
                {!pendingLeave.length && (
                  <p className="muted-copy">No leave waiting. The queue is clear.</p>
                )}
              </div>
            </div>
            {decidedLeave.length > 0 && (
              <div className="chunk-group">
                <div className="chunk-head">
                  <h3>Decided</h3>
                  <span className="group-count">{decidedLeave.length}</span>
                </div>
                <div className="record-list">
                  {decidedLeave.slice(0, 5).map((request) => {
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
                          {request.note && <small>{request.note}</small>}
                          {request.decidedBy && (
                            <small>
                              {request.decidedBy}
                              {request.decidedOn ? ` · ${formatDay(request.decidedOn)}` : ""}
                            </small>
                          )}
                        </span>
                        <Tag tone={request.status === "approved" ? "success" : "danger"}>
                          {request.status === "approved" ? "Approved" : "Declined"}
                        </Tag>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel
        title="Safety log"
        subtitle="Collisions, breakdowns, theft, assaults, and near misses"
        action={
          canReport ? (
            <Button size="sm" variant="outline" onClick={() => setReporting(true)}>
              <FileWarning />
              Report incident
            </Button>
          ) : (
            <Tag tone="neutral">Read only</Tag>
          )
        }
      >
        <div className="chunk-groups">
          <div className="chunk-group">
            <div className="chunk-head">
              <h3>Open</h3>
              <span className="group-count">{openIncidents.length}</span>
            </div>
            <div className="record-list">
              {openIncidents.map((incident) => {
                const driver = drivers.find((item) => item.id === incident.driverId);
                const vehicle = vehicles.find((item) => item.id === incident.vehicleId);
                return (
                  <div className="record-row" key={incident.id}>
                    <span>
                      <strong>
                        {canManageIncidents ? "Handle" : "Review"} · {incident.kind} ·{" "}
                        {driver?.name ?? incident.driverId}
                      </strong>{" "}
                      <small>
                        Owner: {driver?.name ?? incident.driverId} · Vehicle:{" "}
                        {vehicle?.plate ?? incident.vehicleId} · {formatDay(incident.occurredOn)} ·{" "}
                        {incident.location}
                      </small>
                      <small>{incident.detail}</small>
                      {incident.policeCase && <small>Police case {incident.policeCase}</small>}
                      {incident.photo && (
                        <AttachmentLink value={incident.photo} label="Incident photo" />
                      )}
                    </span>
                    <span className="chunk-head-actions">
                      <Tag
                        tone={
                          incident.severity === "high"
                            ? "danger"
                            : incident.severity === "medium"
                              ? "warn"
                              : "info"
                        }
                      >
                        {incident.severity}
                      </Tag>{" "}
                      <Tag tone={incident.status === "open" ? "warn" : "info"}>
                        {incident.status}
                      </Tag>
                      {canManageIncidents && incident.status === "open" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const result = acknowledgeIncident(incident.id);
                            setNotice(
                              result.ok
                                ? "Incident acknowledged · owner and manager notified."
                                : result.error,
                            );
                          }}
                        >
                          Acknowledge
                        </Button>
                      )}
                      {canManageIncidents && (
                        <Button size="sm" onClick={() => setResolvingIncident(incident)}>
                          <ClipboardCheck />
                          Resolve
                        </Button>
                      )}
                    </span>
                  </div>
                );
              })}
              {!openIncidents.length && (
                <div className="empty-state compact">
                  <ClipboardCheck />
                  <h3>No open incidents</h3>
                  <p>New reports appear here with severity, owner, and resolution state.</p>
                  {canReport && (
                    <Button size="sm" onClick={() => setReporting(true)}>
                      <FileWarning />
                      Report incident
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
          {resolvedIncidents.length > 0 && (
            <div className="chunk-group">
              <div className="chunk-head">
                <h3>Closed</h3>
                <span className="group-count">{resolvedIncidents.length}</span>
              </div>
              <div className="record-list">
                {resolvedIncidents.slice(0, 4).map((incident) => {
                  const driver = drivers.find((item) => item.id === incident.driverId);
                  return (
                    <div className="record-row" key={incident.id}>
                      <span>
                        <strong>
                          {incident.kind} · {driver?.name ?? incident.driverId}
                        </strong>{" "}
                        <small>
                          {formatDay(incident.occurredOn)} · {incident.location}
                        </small>
                        {incident.resolution && <small>{incident.resolution}</small>}
                      </span>
                      <Tag tone="success">Resolved</Tag>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </Panel>

      {scheduling && (
        <ShiftDialog
          onClose={(message) => {
            setScheduling(false);
            setNotice(message);
          }}
        />
      )}
      {loggingLeave && (
        <LeaveDialog
          onClose={(message) => {
            setLoggingLeave(false);
            setNotice(message);
          }}
        />
      )}
      {reporting && (
        <IncidentDialog
          driverId={drivers[0]?.id ?? ""}
          onClose={(message) => {
            setReporting(false);
            setNotice(message);
          }}
        />
      )}
      {declining && (
        <ResolutionDialog
          title="Decline leave"
          description="The driver sees this reason on their app."
          label="Reason"
          placeholder="Cover is short that weekend. Reapply for the following week."
          action="Decline request"
          onClose={() => setDeclining(null)}
          onSubmit={(text) => {
            const result = decideLeave(declining, "declined", text);
            if (!result.ok) return result.error;
            setNotice("Leave declined · the driver has the reason.");
            return undefined;
          }}
        />
      )}
      {resolvingIncident && (
        <ResolutionDialog
          title={`Resolve ${resolvingIncident.kind.toLowerCase()}`}
          description={`${resolvingIncident.id} · ${resolvingIncident.location}`}
          label="What closed it"
          placeholder="Repairs completed, police report filed, driver debriefed…"
          action="Close incident"
          onClose={() => setResolvingIncident(null)}
          onSubmit={(text) => {
            const result = resolveIncident(resolvingIncident.id, text);
            if (!result.ok) return result.error;
            setNotice("Incident resolved and written to the safety log.");
            return undefined;
          }}
        />
      )}
      {resolvingSos && (
        <ResolutionDialog
          title="Resolve SOS"
          description={`${drivers.find((item) => item.id === resolvingSos.driverId)?.name ?? resolvingSos.driverId} · ${resolvingSos.location}`}
          label="How it was closed"
          placeholder="Driver confirmed safe, ZRP attended, passenger removed…"
          action="Stand down"
          onClose={() => setResolvingSos(null)}
          onSubmit={(text) => {
            const result = resolveSos(resolvingSos.id, text);
            if (!result.ok) return result.error;
            setNotice("SOS stood down · driver confirmed safe.");
            return undefined;
          }}
        />
      )}
    </DriverShell>
  );
}
