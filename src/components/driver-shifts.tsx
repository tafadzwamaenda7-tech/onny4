import { useState } from "react";
import { CalendarClock, Check, Clock3, FileWarning, Phone, Siren } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { IncidentDialog, LeaveDialog } from "@/components/roster-page";
import { Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { SAMPLE_TODAY, sampleLocations, type RosterShift, type SosAlert } from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";
import { sosActionFor } from "@/lib/workflow-links";

function formatDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

const statusTone = {
  active: "success",
  scheduled: "info",
  completed: "neutral",
  missed: "danger",
} as const;

const statusLabel = {
  active: "On shift",
  scheduled: "Scheduled",
  completed: "Completed",
  missed: "Missed",
} as const;

function SosDialog({
  driverId,
  vehicleId,
  onClose,
}: {
  driverId: string;
  vehicleId: string | undefined;
  onClose: (message: string) => void;
}) {
  const { raiseSos } = useDriverState();
  const area = sampleLocations.find((item) => item.vehicleId === vehicleId)?.area ?? "";
  const [location, setLocation] = useState(area);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Raise SOS</DialogTitle>
        <DialogDescription>
          Dispatch is paged on the spot with your driver account, vehicle, and location. Use this
          only when you or a passenger is in danger.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = raiseSos({
              driverId,
              location,
              ...(note.trim() ? { note } : {}),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose("SOS raised · dispatch is responding now.");
          }}
        >
          <Field label="Where are you" hint="Street, suburb, or landmark">
            <Input
              value={location}
              maxLength={90}
              placeholder="Borrowdale Road, near Sam Levy's Village"
              onChange={(event) => setLocation(event.target.value)}
            />
          </Field>
          <Field label="What is happening">
            <Textarea
              value={note}
              rows={3}
              maxLength={180}
              placeholder="Passenger refusing to exit, being followed, medical emergency…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button type="submit" variant="destructive">
              <Siren />
              Send SOS
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DriverShiftsPage() {
  const {
    drivers,
    vehicles,
    rosterShifts,
    leaveRequests,
    incidents,
    sosAlerts,
    actingDriverId,
    activeRole,
    settings,
    setShiftStatus,
  } = useDriverState();
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);
  const [sosOpen, setSosOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [incidentOpen, setIncidentOpen] = useState(false);

  const driver = drivers.find((item) => item.id === actingDriverId) ?? drivers[0];
  const vehicle = vehicles.find((item) => item.driverId === driver?.id);
  const mine = rosterShifts
    .filter((shift) => shift.driverId === driver?.id)
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  const today = mine.filter((shift) => shift.date === SAMPLE_TODAY);
  const upcoming = mine.filter((shift) => shift.date > SAMPLE_TODAY);
  const myLeave = leaveRequests.filter((request) => request.driverId === driver?.id);
  const pendingLeave = myLeave.filter((request) => request.status === "pending");
  const myIncidents = incidents.filter((incident) => incident.driverId === driver?.id);
  const openIncidents = myIncidents.filter((incident) => incident.status !== "resolved");
  const activeSos: SosAlert | undefined = sosAlerts.find(
    (alert) => alert.driverId === driver?.id && alert.status !== "resolved",
  );
  const canClock = can(activeRole, "roster.clock");
  const canReport = can(activeRole, "incidents.report");
  const canRequestLeave = can(activeRole, "leave.request");
  const sosAction = sosActionFor(activeRole);

  function clock(shift: RosterShift, status: "active" | "completed") {
    const result = setShiftStatus(shift.id, status);
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? status === "active"
          ? "You are clocked in. Drive safely."
          : "Shift closed. Hand in your cash before the cut-off."
        : result.error,
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Driver account"
        title="Shifts & safety"
        description="Your roster, leave, incident log, and the SOS line — all in your own account."
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <FileWarning />}
          {notice}
        </Notice>
      )}

      {activeSos ? (
        <Panel
          title="SOS active · dispatch responding"
          subtitle={`Raised ${activeSos.raisedAt} · ${activeSos.location}`}
          action={<Tag tone="danger">Live</Tag>}
          className="sos-panel"
        >
          <div className="record-list">
            <div className="record-row sos-row">
              <span>
                <strong>{activeSos.note ?? "Emergency assistance requested"}</strong>{" "}
                <small>
                  {activeSos.acknowledgedBy
                    ? `${activeSos.acknowledgedBy} acknowledged · stay on the line`
                    : "Waiting for an acknowledgement"}
                </small>
              </span>
              <span className="chunk-head-actions">
                <Button size="sm" variant="destructive" asChild>
                  <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
                    <Phone />
                    Call dispatch
                  </a>
                </Button>
              </span>
            </div>
          </div>
        </Panel>
      ) : (
        <Panel
          title="Emergency line"
          subtitle="SOS is only for danger to you or a passenger"
          action={
            sosAction === "raise" ? (
              <Button variant="destructive" onClick={() => setSosOpen(true)}>
                <Siren />
                Raise SOS
              </Button>
            ) : sosAction === "respond" ? (
              <Button variant="destructive" asChild>
                <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
                  <Phone />
                  Call dispatch
                </a>
              </Button>
            ) : undefined
          }
        >
          <p className="muted-copy">
            SOS pages dispatch with your name, plate, and area. It stays live until a manager stands
            it down. For routine issues, use the incident log below.
          </p>
        </Panel>
      )}

      <Panel
        title="Today"
        subtitle={
          today[0]
            ? `${today[0].start}–${today[0].end} · ${vehicle?.plate ?? "No vehicle"} · ${formatDay(SAMPLE_TODAY)}`
            : formatDay(SAMPLE_TODAY)
        }
        action={
          <Tag tone={today[0] ? statusTone[today[0].status] : "neutral"}>
            {today[0] ? statusLabel[today[0].status] : "Not rostered"}
          </Tag>
        }
      >
        {today.length ? (
          <div className="record-list">
            {today.map((shift) => (
              <div className="record-row" key={shift.id}>
                <span>
                  <strong>
                    {shift.clockIn ? `Clocked in ${shift.clockIn}` : "Not clocked in"}
                    {shift.clockOut ? ` · out ${shift.clockOut}` : ""}
                  </strong>{" "}
                  <small>{shift.note ?? "Report to dispatch at the start of your shift."}</small>
                </span>
                <span className="chunk-head-actions">
                  {canClock && shift.status === "scheduled" && (
                    <Button
                      size="sm"
                      aria-label={`Clock in for the ${shift.start} to ${shift.end} shift`}
                      onClick={() => clock(shift, "active")}
                    >
                      <Clock3 />
                      Clock in
                    </Button>
                  )}
                  {canClock && shift.status === "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Clock out of the ${shift.start} to ${shift.end} shift`}
                      onClick={() => clock(shift, "completed")}
                    >
                      <Check />
                      Clock out
                    </Button>
                  )}
                  {!canClock && <Tag tone="neutral">Read only</Tag>}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state compact">
            <Clock3 />
            <h3>No shift today</h3>
            <p>Dispatch will roster you before your next start.</p>
          </div>
        )}
      </Panel>

      <div className="ops-grid two wide-left">
        <Panel
          title="Upcoming shifts"
          subtitle={`${upcoming.length} shift${upcoming.length === 1 ? "" : "s"} on your roster`}
          action={<Tag tone="info">Scheduled</Tag>}
        >
          {upcoming.length ? (
            <div className="record-list">
              {upcoming.slice(0, 6).map((shift) => (
                <div className="record-row" key={shift.id}>
                  <span>
                    <strong>
                      {formatDay(shift.date)} · {shift.start}–{shift.end}
                    </strong>{" "}
                    <small>{vehicle?.plate ?? "No vehicle"} assigned</small>
                  </span>
                  <Tag tone="info">Scheduled</Tag>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <CalendarClock />
              <h3>No upcoming shifts</h3>
              <p>Your roster is clear. Dispatch will add the next shift here.</p>
            </div>
          )}
        </Panel>

        <Panel
          title="My leave"
          subtitle={`${pendingLeave.length} waiting for approval · ${myLeave.length} total`}
          action={
            canRequestLeave ? (
              <Button size="sm" variant="outline" onClick={() => setLeaveOpen(true)}>
                <CalendarClock />
                Request leave
              </Button>
            ) : (
              <Tag tone="neutral">Read only</Tag>
            )
          }
        >
          <div className="mini-record-list">
            {myLeave.map((request) => (
              <div className="mini-record-row" key={request.id}>
                <span>
                  <strong>
                    {request.kind} · {request.days} {request.days === 1 ? "day" : "days"}
                  </strong>{" "}
                  <small>
                    {formatDay(request.from)}
                    {request.from === request.to ? "" : ` – ${formatDay(request.to)}`}
                  </small>
                  {request.note && <small>{request.note}</small>}
                </span>
                <Tag
                  tone={
                    request.status === "approved"
                      ? "success"
                      : request.status === "declined"
                        ? "danger"
                        : "warn"
                  }
                >
                  {request.status === "pending" ? "Waiting" : request.status}
                </Tag>
              </div>
            ))}
            {!myLeave.length && (
              <div className="empty-state compact">
                <CalendarClock />
                <h3>No leave requests</h3>
                <p>Use Request leave when you need time off. The owner or a manager decides.</p>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel
        title="My safety log"
        subtitle={`${openIncidents.length} open · ${myIncidents.length} total`}
        action={
          canReport ? (
            <Button size="sm" variant="outline" onClick={() => setIncidentOpen(true)}>
              <FileWarning />
              Report incident
            </Button>
          ) : (
            <Tag tone="neutral">Read only</Tag>
          )
        }
      >
        <div className="record-list">
          {myIncidents.map((incident) => (
            <div className="record-row" key={incident.id}>
              <span>
                <strong>
                  {incident.kind} · {formatDay(incident.occurredOn)}
                </strong>{" "}
                <small>{incident.location}</small>
                <small>{incident.detail}</small>
                {incident.resolution && <small>{incident.resolution}</small>}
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
                <Tag
                  tone={
                    incident.status === "resolved"
                      ? "success"
                      : incident.status === "acknowledged"
                        ? "info"
                        : "warn"
                  }
                >
                  {incident.status}
                </Tag>
              </span>
            </div>
          ))}
          {!myIncidents.length && (
            <div className="empty-state compact">
              <FileWarning />
              <h3>No open incidents</h3>
              <p>Report anything unsafe from your next shift so dispatch can follow it up.</p>
            </div>
          )}
        </div>
      </Panel>

      {sosOpen && driver && (
        <SosDialog
          driverId={driver.id}
          vehicleId={vehicle?.id}
          onClose={(message) => {
            setSosOpen(false);
            setNoticeOk(true);
            setNotice(message);
          }}
        />
      )}
      {leaveOpen && driver && (
        <LeaveDialog
          lockedDriverId={driver.id}
          onClose={(message) => {
            setLeaveOpen(false);
            setNoticeOk(true);
            setNotice(message);
          }}
        />
      )}
      {incidentOpen && driver && (
        <IncidentDialog
          driverId={driver.id}
          {...(vehicle ? { vehicleId: vehicle.id } : {})}
          lockedDriverId={driver.id}
          onClose={(message) => {
            setIncidentOpen(false);
            setNoticeOk(true);
            setNotice(message);
          }}
        />
      )}
    </DriverShell>
  );
}
