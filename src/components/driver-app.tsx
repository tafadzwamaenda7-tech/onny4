import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Banknote,
  CalendarClock,
  CarFront,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  Gauge,
  KeyRound,
  MapPin,
  MessageCircle,
  Navigation,
  Play,
  Plus,
  Receipt,
  ShieldCheck,
  Star,
  TriangleAlert,
  Wallet,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { EvidencePicker, AttachmentLink } from "@/components/evidence-picker";
import { DriverDocumentDialog } from "@/components/driver-document-dialog";
import { Choice, Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import {
  ActivityPanel,
  BalancePanel,
  DestinationModePanel,
  EarningsGoalPanel,
  PitStopPanel,
  QuestsPanel,
  RideHistoryPanel,
  RideOffersPanel,
  SurgeMapPanel,
  VerificationPanel,
  type RideNotify,
} from "@/components/ride-ops";
import {
  assignmentForDriver,
  cashForDriver,
  employmentFor,
  expiryLabel,
  expiryTagTone,
  expiryTone,
  money,
  openFaults,
  SAMPLE_TODAY,
  serviceState,
  todayCheckFor,
  type ArrestRecord,
  type Assignment,
  type DriverDocument,
  type Fault,
} from "@/lib/fleet-sample";
import { sampleTrips, tripSummary, type SampleTrip } from "@/lib/driver-sample";
import { estimateTrip, pointForPlace } from "@/lib/road-route";
import { noDriverRecoveryRoute } from "@/lib/workflow-links";

const SUPPORT_CONTACT = "ACC-3100";

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(fileName: string, lines: (string | number)[][]) {
  const body = lines.map((line) => line.map(csvCell).join(",")).join("\n");
  const blob = new Blob([`\uFEFF${body}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function useDriverAccount() {
  const state = useDriverState();
  const driver =
    state.drivers.find((item) => item.id === state.actingDriverId) ?? state.drivers[0] ?? null;
  const vehicle = driver
    ? (state.vehicles.find((item) => item.driverId === driver.id) ?? null)
    : null;
  return { ...state, driver, vehicle };
}

function NoDriver() {
  const { activeRole } = useDriverState();
  return (
    <div className="empty-state">
      <CarFront />
      <h3>No driver account selected</h3>
      <p>Choose a driver to preview from the owner profile, or re-link a driver to a vehicle.</p>
      <Button variant="outline" asChild>
        <Link to={noDriverRecoveryRoute(activeRole)}>Open profile</Link>
      </Button>
    </div>
  );
}

function TripDetailDialog({
  trip,
  driverName,
  plate,
  onClose,
}: {
  trip: SampleTrip;
  driverName: string;
  plate: string;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Trip {trip.id}</DialogTitle>
        <DialogDescription>
          {formatDay(SAMPLE_TODAY)} · {driverName} · {plate}
        </DialogDescription>

        <div className="trip-detail-route">
          <span>
            <small>From</small>
            <strong>{trip.origin}</strong>
          </span>
          <ArrowUpRight aria-hidden="true" />
          <span>
            <small>To</small>
            <strong>{trip.destination}</strong>
          </span>
        </div>

        <div className="trip-detail-grid">
          <div className="trip-detail-cell">
            <span>Time</span>
            <strong>{trip.time}</strong>
          </div>
          <div className="trip-detail-cell">
            <span>Fare</span>
            <strong>{money(trip.fare)}</strong>
          </div>
          <div className="trip-detail-cell">
            <span>Distance</span>
            <strong>{trip.distance.toFixed(1)} km</strong>
          </div>
          <div className="trip-detail-cell">
            <span>On the road</span>
            <strong>{trip.minutes} min</strong>
          </div>
          <div className="trip-detail-cell">
            <span>Payment</span>
            <strong>{trip.payment}</strong>
          </div>
          <div className="trip-detail-cell">
            <span>Record</span>
            <strong>{trip.id}</strong>
          </div>
        </div>

        <div className="dialog-actions">
          <Button onClick={onClose}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function RecordCashDialog({
  driverId,
  onClose,
}: {
  driverId: string;
  onClose: (message: string) => void;
}) {
  const { recordCash } = useDriverState();
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState<"Cash fares" | "Hire deposit">("Cash fares");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Record cash you collected</DialogTitle>
        <DialogDescription>
          Record the amount collected. Accounting banks it to the fleet account after hand-in.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const value = Number(amount);
            if (!Number.isFinite(value) || value <= 0) {
              setError("Enter the cash amount you collected.");
              return;
            }
            recordCash({
              driverId,
              amount: value,
              source,
              note,
              ...(photo ? { photo, photoName } : {}),
            });
            onClose(`${money(value)} cash recorded. Hand it in to accounting before the cut-off.`);
          }}
        >
          <Field label="Amount collected (USD)">
            <Input
              inputMode="decimal"
              value={amount}
              maxLength={8}
              placeholder="0.00"
              onChange={(event) => {
                setAmount(event.target.value.replace(/[^\d.]/g, ""));
                setError("");
              }}
            />
          </Field>
          <Field label="Where it came from">
            <Choice
              label="Cash source"
              value={source}
              onChange={(value) => setSource(value as "Cash fares" | "Hire deposit")}
              options={[
                { value: "Cash fares", label: "Cash fares" },
                { value: "Hire deposit", label: "Hire deposit" },
              ]}
            />
          </Field>
          <Field label="Note" hint="Optional · shown on the cash ledger with your name.">
            <Input
              value={note}
              maxLength={80}
              placeholder="CBD street hailing, 14 trips…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Proof of cash"
            allowFiles
            value={photo || undefined}
            name={photoName || undefined}
            onChange={(value, fileName) => {
              setPhoto(value);
              setPhotoName(fileName);
            }}
            hint="Photograph your cash sheet or upload it as a PDF."
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <KeyRound />
            Record cash
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReportIssueDialog({
  vehicleId,
  plate,
  onClose,
}: {
  vehicleId: string;
  plate: string;
  onClose: (message: string) => void;
}) {
  const { reportFault } = useDriverState();
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<Fault["severity"]>("medium");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Report an issue · {plate}</DialogTitle>
        <DialogDescription>
          The workshop sees this immediately with your photo and note.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) {
              setError("Say what is wrong with the vehicle.");
              return;
            }
            reportFault({
              vehicleId,
              title: title.trim(),
              severity,
              estimate: 0,
              note: note.trim(),
              ...(photo ? { photo } : {}),
            });
            onClose(`Issue reported for ${plate}. The workshop has it in the queue.`);
          }}
        >
          <Field label="What is wrong?">
            <Input
              value={title}
              maxLength={90}
              placeholder="Brakes squealing, tyre pressure warning…"
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
              }}
            />
          </Field>
          <Field label="How urgent is it?">
            <Choice
              label="Severity"
              value={severity}
              onChange={(value) => setSeverity(value as Fault["severity"])}
              options={[
                { value: "low", label: "Low · can wait" },
                { value: "medium", label: "Medium · book it in" },
                { value: "high", label: "High · stop driving" },
              ]}
            />
          </Field>
          <Field label="Note for the mechanic">
            <Input
              value={note}
              maxLength={160}
              placeholder="When it happens, what it sounds like…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker label="Vehicle photo" value={photo || undefined} onChange={setPhoto} />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit" variant="destructive">
            <TriangleAlert />
            Report issue
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function statusLabel(status: Fault["status"]) {
  return status === "fixed" ? "Fixed" : status === "in garage" ? "In garage" : "Open";
}

function DriverTicketDialog({
  vehicleId,
  plate,
  onClose,
}: {
  vehicleId: string;
  plate: string;
  onClose: (message: string) => void;
}) {
  const { reportTicket } = useDriverState();
  const [authority, setAuthority] = useState<ArrestRecord["authority"]>("ZRP");
  const [offence, setOffence] = useState("");
  const [fine, setFine] = useState("20");
  const [reference, setReference] = useState("");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Post a police or council ticket · {plate}</DialogTitle>
        <DialogDescription>
          Photograph the ticket and post it. It waits for the owner or a manager to approve it. Once
          approved, the fine is added to Money → Expenses and a warning is put on your employment
          record.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const amount = Number(fine);
            if (!offence.trim() || !reference.trim() || !Number.isFinite(amount) || amount <= 0) {
              setError("Add the offence, ticket number, and a fine above zero.");
              return;
            }
            reportTicket({
              vehicleId,
              authority,
              offence: offence.trim(),
              fine: amount,
              reference: reference.trim(),
              ...(photo ? { photo } : {}),
            });
            onClose(
              `Ticket ${reference.trim()} sent for approval. The owner or a manager must approve it before the fine and warning apply.`,
            );
          }}
        >
          <div className="ops-form-row">
            <Field label="Issued by">
              <Choice
                label="Issuing authority"
                value={authority}
                onChange={(value) => setAuthority(value as ArrestRecord["authority"])}
                options={[
                  { value: "ZRP", label: "ZRP · police" },
                  { value: "Harare City Council", label: "Harare City Council" },
                ]}
              />
            </Field>
            <Field label="Ticket number">
              <Input
                value={reference}
                maxLength={24}
                placeholder="ZRP-77420"
                onChange={(event) => {
                  setReference(event.target.value);
                  setError("");
                }}
              />
            </Field>
          </div>
          <Field label="Offence">
            <Input
              value={offence}
              maxLength={90}
              placeholder="e.g. Picking up passengers at an undesignated point"
              onChange={(event) => {
                setOffence(event.target.value);
                setError("");
              }}
            />
          </Field>
          <Field label="Fine · USD">
            <Input
              type="number"
              min={0}
              step="0.01"
              value={fine}
              onChange={(event) => setFine(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Photo of the ticket"
            hint="Take a photo of the ticket on the spot. Kept on the vehicle file as evidence."
            value={photo || undefined}
            onChange={setPhoto}
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit" variant="destructive">
            <Receipt />
            Post ticket
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DayRail({
  cleared,
  checkTime,
  assignment,
  owed,
}: {
  cleared: boolean;
  checkTime: string | undefined;
  assignment: Assignment | undefined;
  owed: number;
}) {
  const steps = [
    {
      key: "pretrip",
      icon: <ShieldCheck />,
      label: "Pre-trip check",
      value: cleared
        ? checkTime
          ? `Cleared ${checkTime}`
          : "Cleared"
        : "Manager check needed before trips",
      state: cleared ? "done" : "warn",
    },
    {
      key: "shift",
      icon: <Clock3 />,
      label: "Shift",
      value: assignment
        ? assignment.status === "active"
          ? `On trip to ${assignment.destination}`
          : `Starts ${assignment.startedAt} · ${assignment.destination}`
        : "No shift assigned today",
      state: assignment ? "now" : "idle",
    },
    {
      key: "cash",
      icon: <Banknote />,
      label: "Cash hand-in",
      value: owed ? `${money(owed)} to hand in` : "Cash clear",
      state: owed ? "warn" : "done",
    },
  ];

  return (
    <section className="day-rail" aria-label="Today at a glance">
      {steps.map((step, index) => (
        <div className={`day-step ${step.state}`} key={step.key}>
          <span className="day-step-mark" aria-hidden="true">
            {step.icon}
          </span>
          <span className="day-step-copy">
            <strong>{step.label}</strong> <small>{step.value}</small>
          </span>
          {index < steps.length - 1 && <span className="day-step-line" aria-hidden="true" />}
        </div>
      ))}
    </section>
  );
}

export function DriverHomePage() {
  const {
    driver,
    vehicle,
    locations,
    assignments,
    checks,
    cashRecords,
    documents,
    faults,
    startAssignment,
    completeAssignment,
    setDriverStatus,
    tripProgress,
  } = useDriverAccount();
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);

  const notify: RideNotify = (tone, text) => {
    setNoticeOk(tone === "success");
    setNotice(text);
  };

  if (!driver) {
    return (
      <DriverShell>
        <NoDriver />
      </DriverShell>
    );
  }

  const assignment = assignmentForDriver(driver.id, assignments);
  const trips = sampleTrips.filter((trip) => trip.driverId === driver.id);
  const summary = tripSummary(trips);
  const cash = cashForDriver(driver.id, cashRecords);
  const owed = cash
    .filter((entry) => entry.status !== "banked")
    .reduce((total, entry) => total + entry.amount, 0);
  const banked = cash
    .filter((entry) => entry.status === "banked")
    .reduce((total, entry) => total + entry.amount, 0);
  const cashTotal = owed + banked;
  const settledPct = cashTotal ? Math.round((banked / cashTotal) * 100) : 0;
  const jobStage = assignment?.status === "active" ? 1 : assignment?.status === "completed" ? 2 : 0;
  const check = todayCheckFor(driver.id, checks);
  const cleared = check?.result === "cleared";
  const vehicleDocs = vehicle ? documents.filter((doc) => doc.vehicleId === vehicle.id) : [];
  const nextDoc = [...vehicleDocs].sort((a, b) => a.expiresOn.localeCompare(b.expiresOn))[0];
  const vehicleFaults = vehicle ? openFaults(faults, vehicle.id) : [];
  const service = vehicle ? serviceState(vehicle) : null;
  const location = vehicle ? locations.find((item) => item.vehicleId === vehicle.id) : undefined;
  const online = driver.status === "online";
  const invited = driver.status === "invited";
  const parked = vehicle?.status === "workshop";
  // The driver sees their own trip ETA without exposing the fleet-wide map.
  const tripEta = (() => {
    if (!assignment || assignment.status !== "active") return null;
    const from = pointForPlace(location?.area);
    const to = pointForPlace(assignment.destination);
    if (!from || !to) return null;
    return estimateTrip(from, to, tripProgress[assignment.id] ?? 0.24);
  })();
  const nextAction =
    assignment?.status === "assigned"
      ? cleared
        ? "Reach the pickup, then start the trip"
        : "Pass the pre-trip check before starting"
      : assignment?.status === "active"
        ? `Drive to ${assignment.destination}, then complete the trip`
        : "Confirm the fare with the rider";

  function start() {
    if (!assignment) return;
    const result = startAssignment(assignment.id);
    setNoticeOk(result.ok);
    setNotice(result.ok ? `Trip to ${assignment.destination} started.` : result.error);
  }

  function complete() {
    if (!assignment) return;
    completeAssignment(assignment.id);
    setNoticeOk(true);
    setNotice(`Trip to ${assignment.destination} completed. Ask the rider to confirm the fare.`);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Driver account"
        title="My day"
        description={`${driver.name} · ${driver.id} · ${vehicle?.plate ?? "No vehicle linked"}`}
        action={
          <Tag tone={invited ? "warn" : online ? "success" : "neutral"}>
            {invited ? "Invitation pending" : online ? "Online" : "Offline"}
          </Tag>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <TriangleAlert />}
          {notice}
        </Notice>
      )}

      <section className="gig-hero">
        <div className="gig-hero-top">
          <span className={`gig-avatar ${online ? "is-live" : ""}`}>
            {driver.photo ? (
              <img src={driver.photo} alt={`${driver.name} photo`} />
            ) : (
              initialsOf(driver.name)
            )}
            <span className={`gig-presence ${online ? "on" : ""}`} aria-hidden="true" />
          </span>
          <div className="gig-hero-copy">
            <span className="gig-kicker">
              {assignment
                ? (assignment.note ?? `Shift · starts ${assignment.startedAt}`)
                : "No shift assigned today"}
            </span>
            <h2>{driver.name}</h2>
            <p>
              <Star />
              {driver.rating === null ? "New driver" : driver.rating.toFixed(1)} ·{" "}
              {vehicle?.plate ?? "No vehicle"} · {location?.area ?? "Harare"}
            </p>
          </div>
          <span className={`gig-live ${online ? "on" : ""}`}>
            <small>{online ? "Live · taking jobs" : "Away · no new jobs"}</small>
            <Switch
              checked={online}
              disabled={invited || parked}
              aria-label={`${driver.name}: ${online ? "online, receiving work" : "away, not receiving work"}. Toggle availability.`}
              onCheckedChange={(value) => {
                setDriverStatus(driver.id, value ? "online" : "offline");
                setNoticeOk(true);
                setNotice(
                  value
                    ? "You are online. Dispatch can assign work to you."
                    : "You are offline. You will not receive new work.",
                );
              }}
            />
          </span>
        </div>

        <div className="gig-stats">
          <div>
            <span>
              <Wallet />
              Fares on file
            </span>
            <strong>{money(summary.fare)}</strong> <small>{summary.count} trips recorded</small>
          </div>
          <div>
            <span>
              <Banknote />
              Cash to hand in
            </span>
            <strong>{money(owed)}</strong>
            <span
              className="gig-bar"
              role="progressbar"
              aria-label={`${settledPct}% of collected cash banked`}
              aria-valuenow={settledPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${settledPct}%` }} />
            </span>
            <small>
              {owed
                ? `${money(banked)} of ${money(cashTotal)} banked · hand in ${money(owed)}`
                : "Nothing to hand in · cash clear"}
            </small>
          </div>
          <div>
            <span>
              <ShieldCheck />
              Pre-trip
            </span>
            <strong>{cleared ? "Cleared" : "Not cleared"}</strong>{" "}
            <small>
              {check ? `Sobriety ${check.sobriety} · ${check.time}` : "Manager check needed"}
            </small>
          </div>
        </div>

        <div className="gig-foot">
          <span className={`driver-status ${driver.status}`}>
            <span className="status-dot" />
            {invited ? "Invited" : online ? "Online" : "Offline"}
          </span>
          <small>
            {parked
              ? `${vehicle?.plate} is in the workshop · availability locked`
              : online
                ? "Receiving work from dispatch"
                : "Go online to receive work"}
          </small>
          <Link to="/driver/earnings">
            Earnings
            <ArrowUpRight />
          </Link>
        </div>
      </section>

      <DayRail cleared={cleared} checkTime={check?.time} assignment={assignment} owed={owed} />

      <section className="ride-day" aria-label="Street ride offers">
        <div className="ops-grid two wide-left">
          <div className="panel-stack">
            <RideOffersPanel notify={notify} />
            <SurgeMapPanel />
          </div>
          <div className="panel-stack">
            <DestinationModePanel notify={notify} />
            <PitStopPanel notify={notify} />
            <EarningsGoalPanel notify={notify} />
          </div>
        </div>
      </section>

      {!cleared && (
        <div className="gig-gate">
          <ShieldCheck />
          <div>
            <strong>Pre-trip check not cleared</strong>
            <p>
              A manager has to record a passing sobriety test and walk-around before dispatch can
              start your trip.
            </p>
          </div>
        </div>
      )}

      <div className="day-layout">
        <div className="day-main">
          <Panel
            title={assignment ? "Current work" : "No work assigned"}
            subtitle="Dispatch assigns street shifts and booked hires"
            action={
              assignment ? (
                <Tag tone={assignment.status === "active" ? "success" : "info"}>
                  {assignment.status === "active" ? "On trip" : "Scheduled"}
                </Tag>
              ) : undefined
            }
          >
            {assignment ? (
              <div className="gig-job">
                <div className="gig-route">
                  <span className="gig-route-line">
                    <span />
                    <span />
                  </span>
                  <div>
                    <strong>{assignment.destination}</strong>{" "}
                    <small>
                      {assignment.kind} · {assignment.days} {assignment.days === 1 ? "day" : "days"}{" "}
                      · {assignment.fare ? money(assignment.fare) : "metered fare"}
                    </small>
                  </div>
                </div>

                <ol className="job-steps" aria-label="Trip progress">
                  {(["assigned", "active", "completed"] as const).map((step, index) => {
                    const state = index < jobStage ? "done" : index === jobStage ? "now" : "next";
                    const label =
                      step === "assigned"
                        ? "Assigned"
                        : step === "active"
                          ? "On trip"
                          : "Completed";
                    const detail =
                      step === "assigned"
                        ? "Job booked — check the vehicle and start"
                        : step === "active"
                          ? "On the way — drive to the rider and complete"
                          : "Finished — confirm the fare with the rider";
                    return (
                      <li
                        className={`job-step ${state}`}
                        key={step}
                        aria-label={`Step ${index + 1} of 3: ${label}. ${detail}. ${state === "done" ? "Done" : state === "now" ? "Current step" : "Upcoming"}`}
                      >
                        <span className="job-step-dot" aria-hidden="true">
                          {state === "done" ? <Check /> : index + 1}
                        </span>
                        <span className="job-step-label">{label}</span>
                      </li>
                    );
                  })}
                </ol>

                <div className="gig-job-meta">
                  <span>
                    <ClipboardCheck />
                    <strong>Next:</strong> {nextAction}
                  </span>
                  <span>
                    <Clock3 />
                    {assignment.status === "active"
                      ? `Started ${assignment.startedAt}`
                      : `Starts ${assignment.startedAt}`}
                  </span>
                  <span>
                    <CarFront />
                    {vehicle?.plate ?? assignment.vehicleId}
                  </span>
                  {tripEta && (
                    <span>
                      <Clock3 />
                      ETA {tripEta.etaMinutes} min · {tripEta.kmLeft.toFixed(1)} km left
                    </span>
                  )}
                  {assignment.note && (
                    <span>
                      <ClipboardCheck />
                      {assignment.note}
                    </span>
                  )}
                </div>
                <div className="gig-job-actions">
                  {assignment.status === "assigned" && (
                    <Button onClick={start} disabled={!cleared}>
                      <Play />
                      Start trip
                    </Button>
                  )}
                  {assignment.status === "active" && (
                    <>
                      <Button onClick={complete}>
                        <Check />
                        Complete trip
                      </Button>
                      <Button variant="outline" asChild>
                        <Link to="/track/$vehicleId" params={{ vehicleId: assignment.vehicleId }}>
                          <Navigation />
                          Open route
                        </Link>
                      </Button>
                    </>
                  )}
                  <Button variant="ghost" asChild>
                    <Link to="/driver/jobs">
                      All jobs
                      <ChevronRight />
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="empty-state compact">
                <CalendarClock />
                <h3>No job assigned</h3>
                <p>Go online to receive work from dispatch, or check your jobs list.</p>
                {online || invited || parked ? (
                  <Button asChild>
                    <Link to="/driver/jobs">
                      <CalendarClock />
                      View all jobs
                    </Link>
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setDriverStatus(driver.id, "online");
                      setNoticeOk(true);
                      setNotice("You are online. Dispatch can assign work to you.");
                    }}
                  >
                    <Play />
                    Go online
                  </Button>
                )}
                <Button variant="outline" asChild>
                  <Link to="/chat/$contactId" params={{ contactId: SUPPORT_CONTACT }}>
                    <MessageCircle />
                    Message dispatch
                  </Link>
                </Button>
              </div>
            )}
          </Panel>

          <div className="gig-quick">
            <Link to="/driver/jobs" className="gig-quick-item">
              <span className="gig-quick-icon" aria-hidden="true">
                <CalendarClock />
              </span>
              <span className="gig-quick-copy">
                <strong>Jobs &amp; schedule</strong> <small>Assigned shifts and hires</small>
              </span>
              <ArrowUpRight className="gig-quick-go" aria-hidden="true" />
            </Link>
            <Link to="/driver/earnings" className="gig-quick-item">
              <span className="gig-quick-icon" aria-hidden="true">
                <Wallet />
              </span>
              <span className="gig-quick-copy">
                <strong>Earnings &amp; cash</strong>{" "}
                <small>{owed ? `${money(owed)} to hand in` : "Cash clear"}</small>
              </span>
              <ArrowUpRight className="gig-quick-go" aria-hidden="true" />
            </Link>
            <Link to="/driver/vehicle" className="gig-quick-item">
              <span className="gig-quick-icon" aria-hidden="true">
                <Wrench />
              </span>
              <span className="gig-quick-copy">
                <strong>Vehicle care</strong>{" "}
                <small>
                  {vehicleFaults.length
                    ? `${vehicleFaults.length} open issue(s)`
                    : "Report an issue"}
                </small>
              </span>
              <ArrowUpRight className="gig-quick-go" aria-hidden="true" />
            </Link>
            <Link to="/driver/roads" className="gig-quick-item">
              <span className="gig-quick-icon" aria-hidden="true">
                <MapPin />
              </span>
              <span className="gig-quick-copy">
                <strong>Roads &amp; parking</strong>{" "}
                <small>Traffic, roadblocks &amp; parking</small>
              </span>
              <ArrowUpRight className="gig-quick-go" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="day-side">
          <Panel
            title="My vehicle"
            subtitle={
              vehicle ? `${vehicle.plate} · ${vehicle.year} ${vehicle.colour}` : "No vehicle linked"
            }
            action={
              vehicle ? (
                <Tag
                  tone={
                    service?.tone === "overdue"
                      ? "danger"
                      : service?.tone === "due"
                        ? "warn"
                        : "success"
                  }
                >
                  {service?.label ?? "Service ok"}
                </Tag>
              ) : undefined
            }
          >
            {vehicle ? (
              <>
                <div className="vehicle-facts">
                  {[
                    {
                      icon: <Gauge />,
                      label: "Odometer",
                      value: `${vehicle.odometer.toLocaleString()} km`,
                    },
                    { icon: <Wrench />, label: "Service", value: service?.label ?? "—" },
                    {
                      icon: <ClipboardCheck />,
                      label: "Next document",
                      value: nextDoc
                        ? `${nextDoc.kind} · ${expiryLabel(nextDoc.expiresOn)}`
                        : "None on file",
                    },
                    {
                      icon: <TriangleAlert />,
                      label: "Open issues",
                      value: `${vehicleFaults.length} on file`,
                    },
                    {
                      icon: <MapPin />,
                      label: "Tracker",
                      value: vehicle.tracker.active ? "Live" : "Inactive",
                    },
                  ].map((fact) => (
                    <div className="vehicle-fact" key={fact.label}>
                      <span className="vehicle-fact-icon" aria-hidden="true">
                        {fact.icon}
                      </span>
                      <span className="vehicle-fact-copy">
                        <small>{fact.label}</small>
                        <strong>{fact.value}</strong>
                      </span>
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="panel-button" asChild>
                  <Link to="/driver/vehicle">
                    <Wrench />
                    Open vehicle
                    <ChevronRight />
                  </Link>
                </Button>
              </>
            ) : (
              <p className="muted-copy">No vehicle is linked to your account yet.</p>
            )}
          </Panel>

          {(vehicleFaults.length > 0 || nextDoc) && (
            <Panel
              title="Vehicle alerts"
              subtitle="Anything the fleet needs to know before you drive"
              action={
                <Tag tone={vehicleFaults.length ? "warn" : "info"}>
                  {vehicleFaults.length + (nextDoc ? 1 : 0)} checks
                </Tag>
              }
            >
              <div className="mini-record-list">
                {vehicleFaults.slice(0, 3).map((fault) => (
                  <div className="mini-record-row" key={fault.id}>
                    <span>
                      <strong>{fault.title}</strong>{" "}
                      <small>
                        {fault.id} · {statusLabel(fault.status)} · reported{" "}
                        {formatDay(fault.reportedOn)}
                      </small>
                      {fault.photo && <AttachmentLink value={fault.photo} label="Issue photo" />}
                    </span>
                    <Tag tone={fault.severity === "high" ? "danger" : "warn"}>{fault.severity}</Tag>
                  </div>
                ))}
                {nextDoc && (
                  <div className="mini-record-row">
                    <span>
                      <strong>{nextDoc.kind}</strong>{" "}
                      <small>
                        {vehicle?.plate ?? "Vehicle"} · {formatDay(nextDoc.expiresOn)}
                      </small>
                    </span>
                    <Tag tone={expiryTagTone(expiryTone(nextDoc.expiresOn))}>
                      {expiryLabel(nextDoc.expiresOn)}
                    </Tag>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </DriverShell>
  );
}

export function DriverJobsPage() {
  const { driver, vehicle, assignments, hires, checks, startAssignment, completeAssignment } =
    useDriverAccount();
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);

  const notify: RideNotify = (tone, text) => {
    setNoticeOk(tone === "success");
    setNotice(text);
  };

  if (!driver) {
    return (
      <DriverShell>
        <NoDriver />
      </DriverShell>
    );
  }

  const mine = assignments
    .filter((assignment) => assignment.driverId === driver.id)
    .sort((a, b) => {
      const order = { active: 0, assigned: 1, completed: 2 } as const;
      return order[a.status] - order[b.status];
    });
  const myHires = hires.filter((hire) => hire.driverId === driver.id);
  const cleared = todayCheckFor(driver.id, checks)?.result === "cleared";

  function start(id: string, destination: string) {
    const result = startAssignment(id);
    setNoticeOk(result.ok);
    setNotice(result.ok ? `Trip to ${destination} started.` : result.error);
  }

  function complete(id: string, destination: string) {
    completeAssignment(id);
    setNoticeOk(true);
    setNotice(`Trip to ${destination} completed.`);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Dispatch"
        title="Jobs"
        description="Street shifts, booked hires, and completed work on your account."
        action={
          <Button variant="outline" asChild>
            <Link to="/chat/$contactId" params={{ contactId: SUPPORT_CONTACT }}>
              <MessageCircle />
              Message dispatch
            </Link>
          </Button>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <TriangleAlert />}
          {notice}
        </Notice>
      )}

      {!cleared && (
        <div className="gig-gate">
          <ShieldCheck />
          <div>
            <strong>You cannot start a trip yet</strong>
            <p>Dispatch needs a passing pre-trip check for you today.</p>
          </div>
        </div>
      )}

      <RideOffersPanel notify={notify} />

      <div className="ops-grid two wide-left">
        <Panel title="My assignments" subtitle={`${mine.length} records on this account`}>
          {mine.length ? (
            <div className="assignment-list">
              {mine.map((assignment) => (
                <div className="assignment-row" key={assignment.id}>
                  <span className="assignment-copy">
                    <strong>{assignment.destination}</strong>{" "}
                    <small>
                      {assignment.status === "assigned"
                        ? "Scheduled · start when you reach the pickup"
                        : assignment.status === "active"
                          ? "On trip · complete when you drop off"
                          : "Completed · fare confirmed with the rider"}
                    </small>{" "}
                    <small>
                      {assignment.kind} · {assignment.days} day{assignment.days === 1 ? "" : "s"} ·{" "}
                      {assignment.fare ? money(assignment.fare) : "metered"} ·{" "}
                      {assignment.hireId ?? assignment.id}
                    </small>
                  </span>
                  <span className="assignment-vehicle">
                    {vehicle?.plate ?? assignment.vehicleId}
                    <small>{assignment.startedAt}</small>
                  </span>
                  {assignment.status === "assigned" && (
                    <Button
                      size="sm"
                      disabled={!cleared}
                      onClick={() => start(assignment.id, assignment.destination)}
                    >
                      <Play />
                      Start
                    </Button>
                  )}
                  {assignment.status === "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => complete(assignment.id, assignment.destination)}
                    >
                      <Check />
                      Complete
                    </Button>
                  )}
                  {assignment.status === "completed" && <Tag tone="success">Completed</Tag>}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <CalendarClock />
              <h3>No assignments</h3>
              <p>Go online from My day and dispatch will route work to you.</p>
              <Button asChild>
                <Link to="/driver">
                  <CalendarClock />
                  Open My day
                </Link>
              </Button>
            </div>
          )}
        </Panel>

        <Panel title="Booked hires" subtitle="Private bookings on your vehicle">
          {myHires.length ? (
            <div className="mini-record-list">
              {myHires.map((hire) => (
                <div className="mini-record-row" key={hire.id}>
                  <span>
                    <strong>
                      {hire.client} · {hire.destination}
                    </strong>{" "}
                    <small>
                      {hire.id} · {hire.days} days from {formatDay(hire.startOn)} ·{" "}
                      {money(hire.price)}
                    </small>
                  </span>
                  <Tag
                    tone={
                      hire.status === "completed"
                        ? "success"
                        : hire.status === "cancelled"
                          ? "danger"
                          : hire.status === "upcoming"
                            ? "info"
                            : "warn"
                    }
                  >
                    {hire.status}
                  </Tag>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-copy">No private hires booked for you yet.</p>
          )}
        </Panel>
      </div>

      <RideHistoryPanel />
    </DriverShell>
  );
}

export function DriverEarningsPage() {
  const { driver, cashRecords, vehicle } = useDriverAccount();
  const [cashOpen, setCashOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<SampleTrip | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);

  const notify: RideNotify = (tone, text) => {
    setNoticeOk(tone === "success");
    setNotice(text);
  };

  if (!driver) {
    return (
      <DriverShell>
        <NoDriver />
      </DriverShell>
    );
  }

  const cash = cashForDriver(driver.id, cashRecords);
  const owed = cash
    .filter((entry) => entry.status !== "banked")
    .reduce((total, entry) => total + entry.amount, 0);
  const banked = cash
    .filter((entry) => entry.status === "banked")
    .reduce((total, entry) => total + entry.amount, 0);
  const trips = sampleTrips.filter((trip) => trip.driverId === driver.id);
  const summary = tripSummary(trips);

  function exportEarnings() {
    const fileName = `onny4-earnings-${driver!.id}-${SAMPLE_TODAY}.csv`;
    downloadCsv(fileName, [
      ["Onny4 taxis", "Driver earnings export"],
      ["Driver", driver!.name],
      ["Driver ID", driver!.id],
      ["Vehicle", vehicle?.plate ?? "No vehicle linked"],
      ["As of", formatDay(SAMPLE_TODAY)],
      [],
      ["Summary"],
      ["Cash to hand in", owed.toFixed(2)],
      ["Banked", banked.toFixed(2)],
      ["Fares on file", summary.fare.toFixed(2)],
      ["Trips", summary.count],
      ["Distance km", summary.distance.toFixed(1)],
      ["Minutes", summary.minutes],
      [],
      ["Cash ledger"],
      ["ID", "Date", "Reference", "Amount USD", "Status", "Recorded by", "Source"],
      ...cash.map((entry) => [
        entry.id,
        formatDay(entry.date),
        entry.reference,
        entry.amount.toFixed(2),
        entry.status,
        entry.recordedBy,
        entry.source,
      ]),
      [],
      ["Trips"],
      ["ID", "Time", "Origin", "Destination", "Distance km", "Minutes", "Fare USD", "Payment"],
      ...trips.map((trip) => [
        trip.id,
        trip.time,
        trip.origin,
        trip.destination,
        trip.distance.toFixed(1),
        trip.minutes,
        trip.fare.toFixed(2),
        trip.payment,
      ]),
    ]);
    setNotice(`Exported ${cash.length} cash records and ${trips.length} trips to ${fileName}.`);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Driver account"
        title="Earnings"
        description={`${driver.name} · cash position, fares on file, and trip history.`}
        action={
          <div className="header-actions">
            <Button variant="outline" onClick={exportEarnings}>
              <Download />
              Export CSV
            </Button>
            <Button onClick={() => setCashOpen(true)}>
              <Plus />
              Record cash
            </Button>
          </div>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <TriangleAlert />}
          {notice}
        </Notice>
      )}

      <section className="money-hero" aria-label="Cash position">
        <div className="money-hero-main">
          <div>
            <p className="eyebrow">Cash to hand in</p>
            <h2>{money(owed)}</h2>
            <p>
              {owed
                ? "Hand this in to accounting before your cut-off."
                : "Nothing to hand in. Your cash position is clear."}
            </p>
          </div>
        </div>
        <div className="money-hero-stats">
          <div>
            <span>Banked</span>
            <strong>{money(banked)}</strong> <small>Settled to the company account</small>
          </div>
          <div>
            <span>Fares on file</span>
            <strong>{money(summary.fare)}</strong> <small>{summary.count} trips</small>
          </div>
          <div>
            <span>Distance</span>
            <strong>{summary.distance.toFixed(1)} km</strong>{" "}
            <small>{summary.minutes} min on the road</small>
          </div>
        </div>
      </section>

      <div className="ops-grid two wide-left">
        <BalancePanel notify={notify} />
        <div className="panel-stack">
          <EarningsGoalPanel notify={notify} />
          <QuestsPanel />
          <ActivityPanel />
        </div>
      </div>

      <div className="ops-grid two wide-left">
        <Panel
          title="Cash ledger"
          subtitle="Every hand-in, banked by accounting"
          action={
            <Button size="sm" variant="outline" onClick={() => setCashOpen(true)}>
              <Plus />
              Add cash
            </Button>
          }
        >
          {cash.length ? (
            <div className="cash-list">
              {cash.map((entry) => (
                <div className={`cash-row ${entry.status}`} key={entry.id}>
                  <span className={`cash-state ${entry.status}`}>
                    {entry.status === "banked" ? <Check /> : <KeyRound />}
                  </span>
                  <span className="cash-copy">
                    <strong>{entry.reference}</strong>{" "}
                    <small>
                      {entry.id} · {formatDay(entry.date)} · {entry.recordedBy}
                    </small>
                    {entry.disputeNote && (
                      <small className="cash-dispute">Disputed · {entry.disputeNote}</small>
                    )}
                    {entry.photo && (
                      <AttachmentLink
                        value={entry.photo}
                        name={entry.photoName}
                        label="Cash proof"
                      />
                    )}
                  </span>
                  <span className="cash-amount">
                    <strong>{money(entry.amount)}</strong>
                    <Tag
                      tone={
                        entry.status === "banked"
                          ? "success"
                          : entry.status === "overdue" || entry.status === "disputed"
                            ? "danger"
                            : "warn"
                      }
                    >
                      {entry.status}
                    </Tag>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-copy">No cash recorded. Add what you collected after your shift.</p>
          )}
        </Panel>

        <Panel
          title="Trip history"
          subtitle={`${trips.length} trips · ${vehicle?.plate ?? "No vehicle"}`}
        >
          {trips.length ? (
            <div className="mini-record-list">
              {trips.map((trip) => (
                <button
                  type="button"
                  className="trip-open"
                  key={trip.id}
                  onClick={() => setSelectedTrip(trip)}
                >
                  <span className="sr-only">Open trip {trip.id}, </span>
                  <div className="mini-record-row">
                    <span>
                      <strong>
                        {trip.origin} → {trip.destination}
                      </strong>{" "}
                      <small>
                        {trip.time} · {trip.distance.toFixed(1)} km · {trip.minutes} min ·{" "}
                        {trip.payment}
                      </small>
                    </span>
                    <span className="trip-open-meta">
                      <strong>{money(trip.fare)}</strong>
                      <ChevronRight aria-hidden="true" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted-copy">No trips on file yet.</p>
          )}
        </Panel>
      </div>

      {cashOpen && (
        <RecordCashDialog
          driverId={driver.id}
          onClose={(message) => {
            setCashOpen(false);
            if (message) setNotice(message);
          }}
        />
      )}

      {selectedTrip && (
        <TripDetailDialog
          trip={selectedTrip}
          driverName={driver.name}
          plate={vehicle?.plate ?? "No vehicle linked"}
          onClose={() => setSelectedTrip(null)}
        />
      )}
    </DriverShell>
  );
}

export function DriverVehiclePage() {
  const { driver, vehicle, documents, faults, assets, arrests } = useDriverAccount();
  const [reportOpen, setReportOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);

  const notify: RideNotify = (tone, text) => {
    setNoticeOk(tone === "success");
    setNotice(text);
  };

  if (!driver) {
    return (
      <DriverShell>
        <NoDriver />
      </DriverShell>
    );
  }

  if (!vehicle) {
    return (
      <DriverShell>
        <OpsHeading
          label="Driver account"
          title="My vehicle"
          description={`${driver.name} · no vehicle linked`}
        />
        <div className="empty-state">
          <CarFront />
          <h3>No vehicle linked</h3>
          <p>The owner needs to link a vehicle before you can start a shift.</p>
          <Button variant="outline" asChild>
            <Link to="/driver">Back to My day</Link>
          </Button>
        </div>
      </DriverShell>
    );
  }

  const service = serviceState(vehicle);
  const docs = documents.filter((doc) => doc.vehicleId === vehicle.id);
  const vehicleFaults = faults.filter((fault) => fault.vehicleId === vehicle.id);
  const vehicleAssets = assets.filter((asset) => asset.vehicleId === vehicle.id);
  const vehicleArrests = arrests.filter((record) => record.vehicleId === vehicle.id);

  return (
    <DriverShell>
      <OpsHeading
        label="Driver account"
        title="My vehicle"
        description="Vehicle facts, documents, issues, and tickets on your assigned vehicle."
        action={
          <div className="heading-actions">
            <Button variant="outline" onClick={() => setReportOpen(true)}>
              <TriangleAlert />
              Report issue
            </Button>
            <Button variant="destructive" onClick={() => setTicketOpen(true)}>
              <Receipt />
              Post ticket
            </Button>
          </div>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <TriangleAlert />}
          {notice}
        </Notice>
      )}

      <section className="vehicle-hero" aria-label="Vehicle facts">
        <div className="vehicle-hero-main">
          <span className="vehicle-hero-icon" aria-hidden="true">
            <CarFront />
          </span>
          <div>
            <div className="vehicle-hero-title">
              <h2>{vehicle.plate}</h2>
              <Tag
                tone={
                  service.tone === "overdue"
                    ? "danger"
                    : service.tone === "due"
                      ? "warn"
                      : "success"
                }
              >
                {service.label}
              </Tag>
            </div>
            <p>
              {vehicle.year} {vehicle.colour} · {vehicle.seats} passenger seats · odometer{" "}
              {vehicle.odometer.toLocaleString()} km
            </p>
          </div>
        </div>
        <div className="vehicle-hero-stats">
          <div>
            <span>Service</span>
            <strong>{service.label}</strong>{" "}
            <small>{Math.max(service.kmRemaining, 0).toLocaleString()} km remaining</small>
          </div>
          <div>
            <span>Open issues</span>
            <strong>{String(openFaults(faults, vehicle.id).length)}</strong>{" "}
            <small>{vehicleFaults.length} recorded in total</small>
          </div>
          <div>
            <span>Tracker</span>
            <strong>{vehicle.tracker.active ? "Live" : "Inactive"}</strong>{" "}
            <small>
              {vehicle.tracker.provider} · {expiryLabel(vehicle.tracker.expiresOn)}
            </small>
          </div>
        </div>
      </section>

      <VerificationPanel driverId={driver.id} driverName={driver.name} notify={notify} />

      <div className="ops-grid two wide-left">
        <Panel title="Documents" subtitle="Fitness, licence, route permit, and insurance">
          <div className="mini-record-list">
            {docs.map((doc) => (
              <div className="mini-record-row" key={doc.id}>
                <span>
                  <strong>{doc.kind}</strong>{" "}
                  <small>
                    {doc.reference} · expires {formatDay(doc.expiresOn)}
                  </small>
                </span>
                <Tag tone={expiryTagTone(expiryTone(doc.expiresOn))}>
                  {expiryLabel(doc.expiresOn)}
                </Tag>
              </div>
            ))}
            {!docs.length && <p className="muted-copy">No documents on file for this vehicle.</p>}
          </div>
        </Panel>

        <Panel
          title="Issues & workshop"
          subtitle="Reported faults, garage visits, and fixes"
          action={
            <Button size="sm" variant="outline" onClick={() => setReportOpen(true)}>
              <Plus />
              Report
            </Button>
          }
        >
          <div className="mini-record-list">
            {vehicleFaults.map((fault) => (
              <div className="mini-record-row" key={fault.id}>
                <span>
                  <strong>{fault.title}</strong>{" "}
                  <small>
                    {fault.id} · {statusLabel(fault.status)} · reported{" "}
                    {formatDay(fault.reportedOn)}
                    {fault.garage ? ` · ${fault.garage}` : ""}
                  </small>
                </span>
                <Tag
                  tone={
                    fault.status === "fixed"
                      ? "success"
                      : fault.severity === "high"
                        ? "danger"
                        : "warn"
                  }
                >
                  {fault.status === "fixed" ? "Fixed" : fault.severity}
                </Tag>
              </div>
            ))}
            {!vehicleFaults.length && <p className="muted-copy">No issues reported.</p>}
          </div>
        </Panel>
      </div>

      <div className="ops-grid two">
        <Panel title="Tyres & parts" subtitle="Fitted to this vehicle">
          {vehicleAssets.length ? (
            <div className="mini-record-list">
              {vehicleAssets.map((asset) => (
                <div className="mini-record-row" key={asset.id}>
                  <span>
                    <strong>
                      {asset.kind} · {asset.description}
                    </strong>{" "}
                    <small>
                      {asset.supplier} · fitted {formatDay(asset.fittedOn)} · {asset.detail}
                    </small>
                  </span>
                  <strong>{money(asset.cost)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-copy">No tyres or parts recorded yet.</p>
          )}
        </Panel>

        <Panel
          title="Tickets & arrests"
          subtitle="Council and police records attached to the vehicle"
          action={
            <Button size="sm" variant="outline" onClick={() => setTicketOpen(true)}>
              <Plus />
              Post ticket
            </Button>
          }
        >
          {vehicleArrests.length ? (
            <div className="mini-record-list">
              {vehicleArrests.map((record) => (
                <div className="mini-record-row" key={record.id}>
                  <span>
                    <strong>
                      {record.authority} · {record.offence}
                    </strong>{" "}
                    <small>
                      {record.id} · {formatDay(record.date)} · {record.reference}
                    </small>
                    {record.photo && (
                      <a
                        className="evidence-link"
                        href={record.photo}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <img
                          className="evidence-thumb"
                          src={record.photo}
                          alt={`Photo of ticket ${record.reference}`}
                        />
                        Ticket photo
                      </a>
                    )}
                  </span>
                  <span className="record-fine">
                    <strong>{money(record.fine)}</strong>
                    <Tag
                      tone={
                        record.approval === "pending"
                          ? "warn"
                          : record.approval === "declined"
                            ? "neutral"
                            : record.status === "paid"
                              ? "success"
                              : "danger"
                      }
                    >
                      {record.approval === "pending"
                        ? "waiting approval"
                        : record.approval === "declined"
                          ? "declined"
                          : record.status}
                    </Tag>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-copy">
              No tickets or arrests on file. Use Post ticket if one is issued.
            </p>
          )}
        </Panel>
      </div>

      {reportOpen && (
        <ReportIssueDialog
          vehicleId={vehicle.id}
          plate={vehicle.plate}
          onClose={(message) => {
            setReportOpen(false);
            if (message) setNotice(message);
          }}
        />
      )}

      {ticketOpen && (
        <DriverTicketDialog
          vehicleId={vehicle.id}
          plate={vehicle.plate}
          onClose={(message) => {
            setTicketOpen(false);
            if (message) setNotice(message);
          }}
        />
      )}
    </DriverShell>
  );
}

export function DriverProfilePage() {
  const {
    driver,
    vehicle,
    cashRecords,
    checks,
    employment,
    driverDocuments,
    profile,
    activeRole,
    switchRole,
  } = useDriverAccount();
  const navigate = useNavigate();
  const [walletDoc, setWalletDoc] = useState<{ document?: DriverDocument } | null>(null);
  const [walletNotice, setWalletNotice] = useState("");
  const [walletNoticeOk, setWalletNoticeOk] = useState(true);
  const [switchOpen, setSwitchOpen] = useState(false);

  const notify: RideNotify = (tone, text) => {
    setWalletNoticeOk(tone === "success");
    setWalletNotice(text);
  };

  if (!driver) {
    return (
      <DriverShell>
        <NoDriver />
      </DriverShell>
    );
  }

  const record = employmentFor(driver.id, employment);
  const cash = cashForDriver(driver.id, cashRecords);
  const owed = cash
    .filter((entry) => entry.status !== "banked")
    .reduce((total, entry) => total + entry.amount, 0);
  const today = todayCheckFor(driver.id, checks);
  const driverDocs = driverDocuments
    .filter((doc) => doc.driverId === driver.id)
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));

  return (
    <DriverShell>
      <OpsHeading
        label="Driver account"
        title="My profile"
        description={`${driver.id} · sub-account of ${profile.fleet}`}
        action={
          activeRole === "driver" ? (
            <Button variant="outline" onClick={() => setSwitchOpen(true)}>
              Switch to owner view
              <ArrowUpRight />
            </Button>
          ) : (
            <Button variant="outline" asChild>
              <Link to="/profile">
                Switch account role
                <ArrowUpRight />
              </Link>
            </Button>
          )
        }
      />

      {walletNotice && (
        <Notice tone={walletNoticeOk ? "success" : "warn"}>
          {walletNoticeOk ? <Check /> : <TriangleAlert />}
          {walletNotice}
        </Notice>
      )}

      <div className="profile-layout">
        <section>
          <div className="profile-identity">
            <span className="avatar">
              {driver.photo ? (
                <img src={driver.photo} alt={`${driver.name} photo`} />
              ) : (
                initialsOf(driver.name)
              )}
            </span>
            <div>
              <h2>{driver.name}</h2>
              <p>
                {driver.rating === null ? "New driver" : `${driver.rating.toFixed(1)} rating`} ·{" "}
                {vehicle?.plate ?? driver.vehicle}
              </p>
              <span className="profile-identity-actions">
                <span className={`driver-status ${driver.status}`}>
                  <span className="status-dot" />
                  {driver.status === "online"
                    ? "Online"
                    : driver.status === "invited"
                      ? "Invited"
                      : "Offline"}
                </span>
                <span className="status-pill">
                  {record?.status === "probation" ? "Probation" : "Active"}
                </span>
              </span>
            </div>
          </div>

          <h3 className="subsection-title">Account</h3>
          {[
            ["Driver account ID", driver.id],
            [
              "Owner",
              profile.fleet === profile.name ? profile.name : `${profile.name} · ${profile.fleet}`,
            ],
            ["Phone", driver.phone],
            ["Vehicle", vehicle?.plate ?? driver.vehicle],
            ["Passenger seats", String(driver.seats)],
            ["Joined the fleet", driver.joined],
            ["Cash position", owed ? `${money(owed)} to hand in` : "Cash clear"],
            ["Pre-trip today", today ? `${today.result} · ${today.time}` : "Not checked"],
            ["Warnings", String(record?.warnings.length ?? 0)],
          ].map(([label, value]) => (
            <div className="profile-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}

          <div className="section-heading warning-heading">
            <h2>Warnings &amp; incidents</h2>
            <span className="text-xs text-muted-foreground">
              {record?.warnings.length ?? 0} recorded
            </span>
          </div>
          <div className="warning-list">
            {record?.warnings.length ? (
              record.warnings.map((warning) => (
                <div className={`warning-row ${warning.severity}`} key={warning.id}>
                  <span className="warning-mark" />
                  <span>
                    <strong>
                      {warning.type} · {formatDay(warning.date)}
                    </strong>{" "}
                    <small>{warning.detail}</small>
                  </span>
                  <Tag
                    tone={
                      warning.severity === "high"
                        ? "danger"
                        : warning.severity === "medium"
                          ? "warn"
                          : "neutral"
                    }
                  >
                    {warning.severity}
                  </Tag>
                </div>
              ))
            ) : (
              <p className="muted-copy">No warnings recorded.</p>
            )}
          </div>
        </section>

        <div className="profile-aside">
          <BalancePanel notify={notify} />
          <VerificationPanel driverId={driver.id} driverName={driver.name} notify={notify} />
          <Panel title="Employment" subtitle="Start date, vehicle stints, and days operated">
            <div className="employment-stints">
              <span className="employment-stints-label">
                {record?.vehicles.length ?? 0} vehicle stint
                {(record?.vehicles.length ?? 0) === 1 ? "" : "s"}
              </span>
              {record?.vehicles.length ? (
                record.vehicles.map((stint) => (
                  <div className="profile-row" key={`${stint.vehicleId}-${stint.from}`}>
                    <span>
                      {stint.vehicleId.replace("VH-", "")} · {formatDay(stint.from)}
                      {stint.to ? ` – ${formatDay(stint.to)}` : " – current"}
                    </span>
                    <strong>{stint.days} days</strong>
                  </div>
                ))
              ) : (
                <p className="muted-copy">No vehicle stint recorded yet.</p>
              )}
            </div>
            <div className="profile-row">
              <span>Started</span>
              <strong>{formatDay(record?.startedOn ?? driver.joined)}</strong>
            </div>
            <div className="profile-row">
              <span>Status</span>
              <strong>{record?.status === "probation" ? "Probation" : "Active"}</strong>
            </div>
          </Panel>

          <Panel
            title="Cash"
            subtitle="Your hand-ins and their status"
            action={<Tag tone={owed ? "warn" : "success"}>{owed ? money(owed) : "Clear"}</Tag>}
          >
            <div className="mini-record-list">
              {cash.slice(0, 4).map((entry) => (
                <div className="mini-record-row" key={entry.id}>
                  <span>
                    <strong>{money(entry.amount)}</strong>{" "}
                    <small>
                      {formatDay(entry.date)} · {entry.source}
                    </small>
                  </span>
                  <Tag
                    tone={
                      entry.status === "banked"
                        ? "success"
                        : entry.status === "overdue" || entry.status === "disputed"
                          ? "danger"
                          : "warn"
                    }
                  >
                    {entry.status}
                  </Tag>
                </div>
              ))}
              {!cash.length && <p className="muted-copy">No cash recorded yet.</p>}
            </div>
            <Button variant="outline" size="sm" className="panel-button" asChild>
              <Link to="/driver/earnings">
                <Wallet />
                Open earnings
                <ChevronRight />
              </Link>
            </Button>
          </Panel>

          <Panel
            title="Document wallet"
            subtitle="Your licence and certificates, with expiry"
            action={
              <Button size="sm" variant="outline" onClick={() => setWalletDoc({})}>
                <Plus />
                Add
              </Button>
            }
          >
            <div className="mini-record-list">
              {driverDocs.map((doc) => {
                const tone = expiryTone(doc.expiresOn);
                return (
                  <div className="mini-record-row" key={doc.id}>
                    <span>
                      <strong>{doc.kind}</strong>{" "}
                      <small>
                        {doc.reference} · {formatDay(doc.expiresOn)}
                      </small>
                    </span>
                    <span className="chunk-head-actions">
                      <Tag tone={expiryTagTone(tone)}>{expiryLabel(doc.expiresOn)}</Tag>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setWalletDoc({ document: doc })}
                      >
                        Renew
                      </Button>
                    </span>
                  </div>
                );
              })}
              {!driverDocs.length && (
                <p className="muted-copy">
                  No documents yet. Add your licence first so dispatch can clear you for trips.
                </p>
              )}
            </div>
            <div className="panel-note">
              <ShieldCheck />
              <p>
                Upload a photo or PDF. Owner, manager, or support verify the same wallet in
                Compliance.
              </p>
            </div>
          </Panel>
        </div>
      </div>

      {walletDoc && (
        <DriverDocumentDialog
          driverId={driver.id}
          driverName={driver.name}
          {...(walletDoc.document ? { document: walletDoc.document } : {})}
          onClose={(message) => {
            setWalletDoc(null);
            if (message) setWalletNotice(message);
          }}
        />
      )}

      {switchOpen && (
        <Dialog open onOpenChange={(value) => !value && setSwitchOpen(false)}>
          <DialogContent>
            <DialogTitle>Switch to owner view?</DialogTitle>
            <DialogDescription>
              You are viewing the driver workspace for {driver.name}. Switching returns you to the
              owner workspace at Overview. Your driver account and all records stay unchanged.
            </DialogDescription>
            <div className="dialog-actions">
              <Button variant="outline" onClick={() => setSwitchOpen(false)}>
                Stay in driver view
              </Button>
              <Button
                onClick={() => {
                  setSwitchOpen(false);
                  switchRole("owner");
                  navigate({ to: "/" });
                }}
              >
                Switch to owner view
                <ArrowUpRight />
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </DriverShell>
  );
}
