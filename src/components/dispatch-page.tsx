import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardCheck,
  MapPin,
  Navigation,
  Play,
  Plus,
  ShieldCheck,
  Siren,
  Timer,
  UsersRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { Choice, Field, FleetMap, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { RideDispatchPanel } from "@/components/ride-ops";
import {
  assignmentForDriver,
  cashForDriver,
  cashTotals,
  DEMO_AS_OF_LABEL,
  expiryLabel,
  expiryTone,
  money,
  sampleShifts,
  SOBRIETY_LIMIT,
  sobrietyVerdict,
  todayCheckFor,
  walkAroundItems,
  type SobrietyTest,
  vehicleForDriver,
  vehicleReadyForDuty,
} from "@/lib/fleet-sample";
import { estimateTrip, pointForPlace } from "@/lib/road-route";
import { teamEntry } from "@/lib/workflow-links";

const statusOrder = { active: 0, assigned: 1, completed: 2 } as const;

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function AssignDialog({
  open,
  onClose,
  defaultDriverId,
  defaultKind,
  hirePreset,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  defaultDriverId?: string;
  defaultKind?: "Street shift" | "Hire";
  hirePreset?:
    | { destination: string; days: number; fare: number; client: string; hireId?: string }
    | undefined;
  onDone: (message: string) => void;
}) {
  const { drivers, vehicles, assignJob } = useDriverState();
  const initialKind: "Street shift" | "Hire" = hirePreset
    ? "Hire"
    : (defaultKind ?? "Street shift");
  const streetZone = "CBD · street hailing";
  const hireRoute = "Harare · private hire";
  const [driverId, setDriverId] = useState(defaultDriverId ?? "");
  const [kind, setKind] = useState<"Street shift" | "Hire">(initialKind);
  const [destination, setDestination] = useState(
    hirePreset?.destination ?? (initialKind === "Hire" ? hireRoute : streetZone),
  );
  const [days, setDays] = useState(String(hirePreset?.days ?? 1));
  const [fare, setFare] = useState(String(hirePreset?.fare ?? 0));
  const [client, setClient] = useState(hirePreset?.client ?? "");
  const [vehicleId, setVehicleId] = useState(
    () =>
      vehicles.find((item) => item.driverId === (defaultDriverId ?? ""))?.id ??
      vehicles.find((item) => !item.driverId && item.status !== "workshop")?.id ??
      "",
  );
  const [error, setError] = useState("");

  const selectedDriver = drivers.find((driver) => driver.id === driverId);
  const linkedVehicle = vehicles.find((item) => item.driverId === driverId);
  const selectable = linkedVehicle
    ? vehicles.filter((item) => item.id === linkedVehicle.id && item.status !== "workshop")
    : vehicles.filter((item) => !item.driverId && item.status !== "workshop");
  const vehicle = vehicles.find((item) => item.id === vehicleId);

  function selectDriver(value: string) {
    setDriverId(value);
    const linked = vehicles.find((item) => item.driverId === value);
    setVehicleId(linked && linked.status !== "workshop" ? linked.id : "");
    setError("");
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Assign work</DialogTitle>
        <DialogDescription>Dispatch a street shift or a booked hire.</DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!driverId) {
              setError("Choose a driver first.");
              return;
            }
            if (!destination.trim()) {
              setError("Add a destination or zone.");
              return;
            }
            const dayCount = Number(days);
            const price = Number(fare);
            if (
              !Number.isFinite(dayCount) ||
              dayCount < 1 ||
              !Number.isFinite(price) ||
              price < 0
            ) {
              setError("Days must be 1 or more, and fare cannot be negative.");
              return;
            }
            if (!vehicle) {
              setError("Choose a roadworthy vehicle for this driver.");
              return;
            }
            if (vehicle.status === "workshop") {
              setError(`${vehicle.plate} is in the workshop. Pick another vehicle.`);
              return;
            }
            const result = assignJob({
              driverId,
              vehicleId: vehicle.id,
              kind,
              destination: destination.trim(),
              days: dayCount,
              fare: price,
              client,
              ...(hirePreset?.hireId ? { hireId: hirePreset.hireId } : {}),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onDone(
              `${selectedDriver?.name ?? "Driver"} assigned to ${destination.trim()} in ${vehicle.plate}.`,
            );
            onClose();
          }}
        >
          <Field label="Driver">
            <Choice
              label="Driver"
              value={driverId}
              onChange={selectDriver}
              options={[
                { value: "", label: "Select a driver" },
                ...drivers
                  .filter((driver) => driver.status !== "invited")
                  .map((driver) => {
                    const linked = vehicles.find((item) => item.driverId === driver.id);
                    const blocked = !vehicleReadyForDuty(linked);
                    return {
                      value: driver.id,
                      disabled: blocked,
                      label: blocked
                        ? `${driver.name} · ${linked ? "vehicle in workshop" : "no fleet vehicle"}`
                        : `${driver.name} · ${driver.status}`,
                    };
                  }),
              ]}
            />
          </Field>
          <div className="ops-form-row">
            <Field label="Assignment">
              <Choice
                label="Assignment type"
                value={kind}
                onChange={(value) => {
                  const next = value as "Street shift" | "Hire";
                  setKind(next);
                  if (destination === streetZone || destination === hireRoute) {
                    setDestination(next === "Hire" ? hireRoute : streetZone);
                  }
                  setError("");
                }}
                options={[
                  { value: "Street shift", label: "Street shift" },
                  { value: "Hire", label: "Booked hire" },
                ]}
              />
            </Field>
            <Field
              label="Vehicle"
              {...(linkedVehicle?.status === "workshop"
                ? {
                    hint: `${linkedVehicle.plate} is in the workshop — pick another vehicle.`,
                  }
                : {})}
            >
              <Choice
                label="Vehicle"
                value={vehicleId}
                onChange={setVehicleId}
                options={[
                  { value: "", label: selectable.length ? "Select a vehicle" : "No vehicle free" },
                  ...selectable.map((item) => ({
                    value: item.id,
                    label: `${item.plate}${item.driverId ? "" : " · free"}`,
                  })),
                ]}
              />
            </Field>
          </div>
          <Field label={kind === "Hire" ? "Destination" : "Zone"}>
            <Input
              value={destination}
              maxLength={80}
              onChange={(event) => setDestination(event.target.value)}
              placeholder={kind === "Hire" ? "e.g. Bulawayo" : "e.g. CBD · street hailing"}
            />
          </Field>
          {kind === "Hire" && (
            <div className="ops-form-row">
              <Field label="Client">
                <Input
                  value={client}
                  maxLength={60}
                  onChange={(event) => setClient(event.target.value)}
                  placeholder="Client or booking name"
                />
              </Field>
              <Field label="Days">
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                />
              </Field>
              <Field label="Price · USD">
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={fare}
                  onChange={(event) => setFare(event.target.value)}
                />
              </Field>
            </div>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit">
            <Plus />
            Assign work
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CheckDialog({
  open,
  onClose,
  driverId,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  driverId: string;
  onDone: (message: string, fail: boolean) => void;
}) {
  const { drivers, vehicles, recordCheck } = useDriverState();
  const driver = drivers.find((item) => item.id === driverId);
  const vehicle = vehicles.find((item) => item.driverId === driverId);
  const blocked = !vehicle || vehicle.status === "workshop";
  const [reading, setReading] = useState("0.00");
  const [observations, setObservations] = useState<Omit<SobrietyTest, "reading">>({
    speech: "clear",
    balance: "steady",
    eyes: "normal",
  });
  const [walk, setWalk] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(walkAroundItems.map((item) => [item, true])),
  );
  const [note, setNote] = useState("");

  const parsed = Number.parseFloat(reading);
  const value = Number.isFinite(parsed) ? Math.min(0.4, Math.max(0, parsed)) : 0;
  const verdict = sobrietyVerdict({ reading: value, ...observations });
  const walked = walkAroundItems.filter((item) => walk[item]).length;
  const complete = walked === walkAroundItems.length;
  const observationRows = [
    { key: "speech", label: "Speech", normal: "clear", warning: "slurred" },
    { key: "balance", label: "Balance", normal: "steady", warning: "unsteady" },
    { key: "eyes", label: "Eyes", normal: "normal", warning: "nystagmus" },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogTitle>Pre-trip check</DialogTitle>
        <DialogDescription>
          {driver?.name ?? "Driver"} · {vehicle?.plate ?? "No vehicle linked"} · breath reading,
          observations, and walk-around
        </DialogDescription>
        {blocked && (
          <p className="form-error" role="alert">
            {vehicle
              ? `${vehicle.plate} is in the workshop. A pre-trip check cannot clear this driver.`
              : "This driver has no fleet vehicle linked. Link one before running a check."}
          </p>
        )}

        <div className={`sobriety-suite ${verdict === "fail" ? "failed" : ""}`}>
          <div className="sobriety-head">
            <Siren />
            <span>
              <strong>Sobriety</strong>{" "}
              <small>Fleet limit {SOBRIETY_LIMIT.toFixed(2)}% BAC · breathalyser</small>
            </span>
            <Tag tone={verdict === "pass" ? "success" : "danger"}>
              {verdict === "pass" ? "Clears" : "Fails"}
            </Tag>
          </div>
          <div className="sobriety-reading">
            <label htmlFor="bac-reading">Breathalyser</label>
            <Input
              id="bac-reading"
              inputMode="decimal"
              value={reading}
              onChange={(event) => {
                const next = event.target.value.replace(/[^\d.]/g, "").slice(0, 4);
                setReading(next);
              }}
              aria-describedby="bac-limit"
            />
            <span id="bac-limit">% BAC</span>
          </div>
          <div className="sobriety-observations">
            {observationRows.map((row) => (
              <div className="observation-row" key={row.key}>
                <span>{row.label}</span>
                <div className="segmented" role="group" aria-label={`${row.label} observation`}>
                  {([row.normal, row.warning] as const).map((option) => (
                    <Button
                      key={option}
                      type="button"
                      variant={observations[row.key] === option ? "secondary" : "ghost"}
                      aria-pressed={observations[row.key] === option}
                      onClick={() =>
                        setObservations((current) => ({ ...current, [row.key]: option }))
                      }
                    >
                      {option[0]!.toUpperCase() + option.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="walk-suite">
          <div className="sobriety-head">
            <ClipboardCheck />
            <span>
              <strong>Walk-around</strong>{" "}
              <small>
                {walked} of {walkAroundItems.length} confirmed
              </small>
            </span>
            <Tag tone={complete ? "success" : "warn"}>{complete ? "Complete" : "Incomplete"}</Tag>
          </div>
          <div className="walk-grid">
            {walkAroundItems.map((item) => {
              const on = Boolean(walk[item]);
              return (
                <button
                  key={item}
                  type="button"
                  className={`walk-item ${on ? "on" : ""}`}
                  aria-pressed={on}
                  onClick={() => setWalk((current) => ({ ...current, [item]: !current[item] }))}
                >
                  {on ? <Check /> : <X />}
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <Field
          label="Note"
          hint={
            verdict === "fail"
              ? "The reading or an observation fails the fleet limit. The driver is stood down immediately."
              : "Record anything the next driver or mechanic should know."
          }
        >
          <Input
            value={note}
            maxLength={140}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional note for the record"
          />
        </Field>
        <Button
          variant={verdict === "pass" ? "default" : "destructive"}
          disabled={blocked || (verdict === "pass" && !complete)}
          onClick={() => {
            if (!vehicle) return;
            recordCheck({
              driverId,
              vehicleId: vehicle.id,
              reading: value,
              observations,
              walkAround: walkAroundItems.filter((item) => walk[item]),
              note,
            });
            onDone(
              verdict === "pass"
                ? `${driver?.name ?? "Driver"} cleared for duty · ${value.toFixed(2)}% BAC.`
                : `${driver?.name ?? "Driver"} stood down and taken offline · ${value.toFixed(2)}% BAC.`,
              verdict === "fail",
            );
            onClose();
          }}
        >
          <ShieldCheck />
          {verdict === "pass" ? "Clear for duty" : "Block and stand down"}
        </Button>
        {verdict === "pass" && !complete && !blocked && (
          <p className="form-error" role="alert">
            Confirm all four walk-around items before clearing the driver. You can still stand a
            driver down with an incomplete walk-around.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DispatchPage() {
  const {
    drivers,
    vehicles,
    assignments,
    locations,
    cashRecords,
    checks,
    hires,
    completeAssignment,
    startAssignment,
    cancelAssignment,
    tripProgress,
    activeRole,
  } = useDriverState();
  const teamTarget = teamEntry(activeRole);
  const [assignFor, setAssignFor] = useState<string | null>(null);
  const [assignKind, setAssignKind] = useState<"Street shift" | "Hire">("Street shift");
  const [checkFor, setCheckFor] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [hirePreset, setHirePreset] = useState<
    | {
        destination: string;
        days: number;
        fare: number;
        client: string;
        hireId?: string;
      }
    | undefined
  >(undefined);

  const active = assignments.filter((assignment) => assignment.status !== "completed");
  const sorted = [...active].sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  const cash = cashTotals(cashRecords);
  const clearedToday = (driverId: string) => todayCheckFor(driverId, checks)?.sobriety === "pass";
  const checkable = drivers.filter(
    (driver) =>
      driver.status !== "invited" && vehicleReadyForDuty(vehicleForDriver(driver.id, vehicles)),
  );
  const free = drivers.filter(
    (driver) =>
      driver.status === "online" &&
      !assignmentForDriver(driver.id, active) &&
      vehicleReadyForDuty(vehicleForDriver(driver.id, vehicles)),
  );
  const assignableFor = (kind: "Street shift" | "Hire") =>
    drivers.filter(
      (driver) =>
        driver.status !== "invited" &&
        vehicleReadyForDuty(vehicleForDriver(driver.id, vehicles)) &&
        (kind === "Hire" || clearedToday(driver.id)) &&
        (kind === "Hire"
          ? !active.some(
              (assignment) => assignment.driverId === driver.id && assignment.kind === "Hire",
            )
          : !active.some((assignment) => assignment.driverId === driver.id)),
    );
  const shiftable = assignableFor("Street shift");
  const hireable = assignableFor("Hire");
  const defaultAssignee = shiftable[0]?.id ?? hireable[0]?.id ?? "";
  const defaultKind: "Street shift" | "Hire" = shiftable.length ? "Street shift" : "Hire";
  const canAssign = Boolean(shiftable.length || hireable.length);
  const defaultHireDriver = hireable[0]?.id ?? "";
  const kindForDriver = (driverId: string): "Street shift" | "Hire" =>
    shiftable.some((driver) => driver.id === driverId) ? "Street shift" : "Hire";
  const canAssignDriver = (driverId: string) =>
    shiftable.some((driver) => driver.id === driverId) ||
    hireable.some((driver) => driver.id === driverId);
  const upcomingHires = hires
    .filter((hire) => hire.status === "upcoming")
    .sort((a, b) => a.startOn.localeCompare(b.startOn));
  const nextHire = upcomingHires.find((hire) => !hire.driverId) ?? upcomingHires[0];

  const onDutyDrivers = drivers.filter(
    (driver) => assignmentForDriver(driver.id, active)?.status === "active",
  );
  const scheduledDrivers = drivers.filter(
    (driver) => assignmentForDriver(driver.id, active)?.status === "assigned",
  );
  const unavailableDrivers = drivers.filter(
    (driver) =>
      !onDutyDrivers.includes(driver) &&
      !scheduledDrivers.includes(driver) &&
      !free.includes(driver),
  );

  function renderDuty(driver: (typeof drivers)[number]) {
    const assignment = assignmentForDriver(driver.id, active);
    const check = todayCheckFor(driver.id, checks);
    const shift = sampleShifts.find((item) => item.driverId === driver.id);
    const driverCash = cashForDriver(driver.id, cashRecords);
    const owed = driverCash
      .filter((record) => record.status !== "banked")
      .reduce((total, record) => total + record.amount, 0);
    const vehicle = vehicles.find((item) => item.driverId === driver.id);
    const invited = driver.status === "invited";
    const stoodDown = driver.status === "offline" && Boolean(assignment);
    return (
      <article className={`duty-card ${invited ? "invited" : driver.status}`} key={driver.id}>
        <div className="duty-head">
          <span className="avatar">
            {driver.name
              .split(" ")
              .slice(0, 2)
              .map((part) => part[0])
              .join("")}
          </span>
          <span className="duty-id">
            <strong>{driver.name}</strong> <small>{vehicle ? vehicle.plate : driver.vehicle}</small>
          </span>
          <Tag
            tone={
              invited
                ? "info"
                : stoodDown
                  ? "danger"
                  : assignment
                    ? assignment.status === "active"
                      ? "success"
                      : "accent"
                    : driver.status === "online"
                      ? "neutral"
                      : "warn"
            }
          >
            {invited
              ? "Invitation"
              : stoodDown
                ? "Stood down"
                : assignment
                  ? assignment.status === "active"
                    ? "On trip"
                    : "Scheduled"
                  : driver.status === "online"
                    ? "Free"
                    : "Offline"}
          </Tag>
        </div>
        <div className="duty-meta">
          <span>
            <Timer />
            {shift ? `${shift.start}–${shift.end} · ${shift.days}` : "No shift set"}
          </span>{" "}
          <span>
            <ClipboardCheck />
            {check
              ? `${check.sobriety === "pass" ? "Sobriety pass" : "Sobriety fail"} · ${
                  check.reading !== undefined ? `${check.reading.toFixed(2)}% · ` : ""
                }${check.time}`
              : "No check today"}
          </span>{" "}
          <span>
            <ClipboardCheck />
            {owed ? `${money(owed)} cash outstanding` : "Cash clear"}
          </span>
        </div>
        {assignment && (
          <div className="duty-assignment">
            <MapPin />
            <span>
              <strong>{assignment.destination}</strong>{" "}
              <small>
                {assignment.kind} · {assignment.note ?? assignment.startedAt}
              </small>
            </span>
          </div>
        )}
        <div className="duty-actions">
          {assignment?.status === "active" && (
            <Button size="sm" variant="ghost" asChild>
              <Link to="/track/$vehicleId" params={{ vehicleId: assignment.vehicleId }}>
                <Navigation />
                Track
              </Link>
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={invited || !vehicleReadyForDuty(vehicle) || !canAssignDriver(driver.id)}
            title={
              vehicle?.status === "workshop"
                ? `${vehicle.plate} is in the workshop`
                : !vehicle
                  ? "No fleet vehicle linked"
                  : !canAssignDriver(driver.id)
                    ? "Complete the current trip before assigning more work"
                    : undefined
            }
            aria-label={
              invited
                ? `Assign ${driver.name} — invitation pending`
                : vehicle?.status === "workshop"
                  ? `Assign ${driver.name} — ${vehicle.plate} is in the workshop`
                  : !vehicle
                    ? `Assign ${driver.name} — no fleet vehicle linked`
                    : !canAssignDriver(driver.id)
                      ? `Assign ${driver.name} — complete the current trip first`
                      : `Assign ${driver.name}`
            }
            onClick={() => {
              setHirePreset(undefined);
              setAssignKind(kindForDriver(driver.id));
              setAssignFor(driver.id);
            }}
          >
            Assign
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={invited || !vehicleReadyForDuty(vehicle)}
            title={
              vehicle?.status === "workshop" ? `${vehicle.plate} is in the workshop` : undefined
            }
            aria-label={
              invited
                ? `Pre-trip check for ${driver.name} — invitation pending`
                : vehicle?.status === "workshop"
                  ? `Pre-trip check for ${driver.name} — ${vehicle.plate} is in the workshop`
                  : !vehicle
                    ? `Pre-trip check for ${driver.name} — no fleet vehicle linked`
                    : `Pre-trip check for ${driver.name}`
            }
            onClick={() => setCheckFor(driver.id)}
          >
            Pre-trip
          </Button>
        </div>
      </article>
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Fleet operations"
        title="Dispatch"
        description="Dispatch street shifts and hires, clear drivers for duty, and watch tracker renewals."
        action={
          <div className="heading-actions">
            <Button
              disabled={!canAssign}
              aria-label={!canAssign ? "Assign work — no driver is available" : "Assign work"}
              onClick={() => {
                setHirePreset(undefined);
                setAssignKind(defaultKind);
                setAssignFor(defaultAssignee);
              }}
            >
              <Plus />
              Assign work
            </Button>
            <Button
              variant="outline"
              onClick={() => setCheckFor(checkable[0]?.id ?? drivers[0]!.id)}
              disabled={!checkable.length}
              aria-label={
                !checkable.length
                  ? "Pre-trip check — no driver has a roadworthy vehicle linked"
                  : "Pre-trip check"
              }
            >
              <ShieldCheck />
              Pre-trip check
            </Button>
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
          <span className="status-dot" />
          {assignments.filter((item) => item.status === "active").length} on duty
        </span>
        <span>{free.length} free now</span>
        <span>{vehicles.filter((item) => item.status === "workshop").length} in workshop</span>
        <span>
          {drivers.filter((driver) => driver.status === "invited").length} invitation pending
        </span>
        <Link to="/money">
          {money(cash.outstanding)} cash not banked
          <ChevronRight />
        </Link>
      </div>

      <RideDispatchPanel notify={(_tone, text) => setNotice(text)} />

      <section className="app-section">
        <div className="app-section-head">
          <h2>On duty</h2>
          <span className="app-section-note">{onDutyDrivers.length} active</span>
        </div>
        <div className="duty-grid">
          {onDutyDrivers.length ? (
            onDutyDrivers.map(renderDuty)
          ) : (
            <div className="empty-state compact">
              <Navigation />
              <h3>No vehicles on duty</h3>
              <p>Assign a cleared driver to put the next vehicle on the road.</p>
              <Button
                size="sm"
                disabled={!canAssign}
                onClick={() => {
                  setHirePreset(undefined);
                  setAssignKind(defaultKind);
                  setAssignFor(defaultAssignee);
                }}
              >
                <Plus />
                Assign work
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="app-section">
        <div className="app-section-head">
          <h2>Scheduled</h2>
          <span className="app-section-note">{scheduledDrivers.length} booked</span>
        </div>
        <div className="duty-grid">
          {scheduledDrivers.length ? (
            scheduledDrivers.map(renderDuty)
          ) : (
            <div className="empty-state compact">
              <CalendarClock />
              <h3>No trips booked</h3>
              <p>Assigned trips and upcoming hires appear here once a driver is attached.</p>
              <Button
                size="sm"
                variant="outline"
                disabled={!canAssign}
                onClick={() => {
                  setHirePreset(undefined);
                  setAssignKind(defaultKind);
                  setAssignFor(defaultAssignee);
                }}
              >
                Assign work
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="app-section">
        <div className="app-section-head">
          <h2>Available now</h2>
          <span className="app-section-note">{free.length} ready</span>
        </div>
        <div className="duty-grid">
          {free.length ? (
            free.map(renderDuty)
          ) : (
            <div className="empty-state compact">
              <UsersRound />
              <h3>No drivers free</h3>
              <p>Every cleared driver is on a job or booked for a hire.</p>
              <Button size="sm" variant="outline" asChild>
                <Link to={teamTarget}>Review team</Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="app-section">
        <div className="app-section-head">
          <h2>Unavailable</h2>
          <span className="app-section-note">{unavailableDrivers.length} blocked</span>
        </div>
        <div className="duty-grid">
          {unavailableDrivers.length ? (
            unavailableDrivers.map(renderDuty)
          ) : (
            <div className="empty-state compact">
              <ShieldCheck />
              <h3>No blocked drivers</h3>
              <p>Every driver is online, cleared, and ready for work.</p>
              <Button size="sm" variant="outline" asChild>
                <Link to={teamTarget}>Manage drivers</Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {upcomingHires.length > 0 && (
        <section className="app-section">
          <div className="app-section-head">
            <h2>Booked hires</h2>
            <span className="app-section-note">{upcomingHires.length} upcoming</span>
          </div>
          <div className="duty-grid">
            {upcomingHires.map((hire) => (
              <article className="duty-card hire-card" key={hire.id}>
                <div className="duty-head">
                  <span className="avatar">
                    <CalendarClock />
                  </span>
                  <span className="duty-id">
                    <strong>{hire.destination} hire</strong>{" "}
                    <small>
                      {shortDate(hire.startOn)} · {hire.days} {hire.days === 1 ? "day" : "days"} ·{" "}
                      {money(hire.price)}
                    </small>
                  </span>
                  <Tag tone={hire.driverId ? "accent" : "warn"}>
                    {hire.driverId ? "Assigned" : "Unassigned"}
                  </Tag>
                </div>
                <p className="hire-copy">
                  {hire.client} · {hire.destination}.{" "}
                  {hire.driverId
                    ? `Assigned to ${drivers.find((driver) => driver.id === hire.driverId)?.name ?? "a driver"}.`
                    : "Assign a cleared driver before departure."}
                  {hire.notes ? ` ${hire.notes}` : ""}
                </p>
                <Button
                  size="sm"
                  disabled={Boolean(hire.driverId) || !hireable.length}
                  title={
                    !hireable.length && !hire.driverId
                      ? "No driver with a roadworthy vehicle is free for a hire"
                      : undefined
                  }
                  aria-label={
                    hire.driverId
                      ? `Hire assigned · ${hire.destination}`
                      : !hireable.length
                        ? `Assign hire · ${hire.destination} — no cleared driver is free`
                        : `Assign hire · ${hire.destination}`
                  }
                  onClick={() => {
                    setHirePreset({
                      destination: hire.destination,
                      days: hire.days,
                      fare: hire.price,
                      client: hire.client,
                      hireId: hire.id,
                    });
                    setAssignKind("Hire");
                    setAssignFor(defaultHireDriver);
                  }}
                >
                  <Plus />
                  {hire.driverId ? "Hire assigned" : "Assign hire"}
                </Button>
              </article>
            ))}
          </div>
        </section>
      )}

      <Panel
        title="Assignment board"
        subtitle={`${sorted.length} open · ${free.length} drivers free`}
        action={
          <Button
            size="sm"
            disabled={!canAssign}
            aria-label={!canAssign ? "New assignment — no driver is available" : "New assignment"}
            onClick={() => {
              setHirePreset(undefined);
              setAssignKind(defaultKind);
              setAssignFor(defaultAssignee);
            }}
          >
            <Plus />
            New assignment
          </Button>
        }
      >
        <div className="assignment-list">
          {sorted.map((assignment) => {
            const driver = drivers.find((item) => item.id === assignment.driverId);
            const vehicle = vehicles.find((item) => item.id === assignment.vehicleId);
            return (
              <div className="assignment-row" key={assignment.id}>
                <span className="avatar">
                  {driver?.name
                    .split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("") ?? "—"}
                </span>
                <span className="assignment-copy">
                  <strong>
                    {driver?.name ?? "Unassigned"} · {assignment.kind}
                  </strong>{" "}
                  <small>
                    {assignment.destination} · {assignment.days}{" "}
                    {assignment.days === 1 ? "day" : "days"}
                    {assignment.fare ? ` · ${money(assignment.fare)}` : ""}
                  </small>
                </span>
                <span className="assignment-vehicle">
                  {vehicle?.plate ?? "—"}
                  <small>{assignment.startedAt}</small>
                </span>
                <Tag tone={assignment.status === "active" ? "success" : "accent"}>
                  {assignment.status === "active" ? "On trip" : "Scheduled"}
                </Tag>
                {assignment.status === "assigned" ? (
                  <span className="row-actions">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const result = cancelAssignment(assignment.id);
                        setNotice(
                          result.ok
                            ? `${assignment.kind} to ${assignment.destination} cancelled. ${vehicle?.plate ?? "The vehicle"} is free again.`
                            : result.error,
                        );
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        const result = startAssignment(assignment.id);
                        setNotice(
                          result.ok
                            ? `${driver?.name ?? "Driver"} started the ${assignment.kind.toLowerCase()} to ${assignment.destination}.`
                            : result.error,
                        );
                      }}
                    >
                      <Play />
                      Start
                    </Button>
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      completeAssignment(assignment.id);
                      setNotice(`${driver?.name ?? "Driver"} completed ${assignment.destination}.`);
                    }}
                  >
                    <Check />
                    Complete
                  </Button>
                )}
              </div>
            );
          })}
          {!sorted.length && (
            <div className="empty-state compact">
              <UsersRound />
              <h3>No open assignments</h3>
              <p>Assign a street shift or hire to get the fleet moving.</p>
              <Button
                size="sm"
                disabled={!canAssign}
                onClick={() => {
                  setHirePreset(undefined);
                  setAssignKind(defaultKind);
                  setAssignFor(defaultAssignee);
                }}
              >
                <Plus />
                New assignment
              </Button>
            </div>
          )}
        </div>
      </Panel>

      <div className="ops-grid wide-left">
        <Panel
          title="Live fleet"
          subtitle="Current area and speed for each tracked vehicle"
          action={
            <Tag tone="success">
              {vehicles.filter((item) => item.tracker.active).length} trackers live
            </Tag>
          }
        >
          <FleetMap />
          <div className="location-list">
            {locations.map((location) => {
              const vehicle = vehicles.find((item) => item.id === location.vehicleId);
              if (!vehicle) return null;
              const trip = assignments.find(
                (item) => item.vehicleId === vehicle.id && item.status === "active",
              );
              const tripFrom = pointForPlace(location.area);
              const tripTo = trip ? pointForPlace(trip.destination) : undefined;
              const eta =
                trip && tripFrom && tripTo
                  ? estimateTrip(tripFrom, tripTo, tripProgress[trip.id] ?? 0.24).etaMinutes
                  : null;
              return (
                <Link
                  className="location-row"
                  key={location.vehicleId}
                  to="/track/$vehicleId"
                  params={{ vehicleId: vehicle.id }}
                >
                  <span className="sr-only">Track live location: </span>{" "}
                  <span className="location-plate">{vehicle.plate}</span>{" "}
                  <span>
                    <strong>{location.area}</strong>{" "}
                    <small>
                      {location.updated} · {location.speed}
                      {eta !== null && trip ? ` · ETA ${eta} min · ${trip.destination}` : ""}
                    </small>
                  </span>{" "}
                  <Tag
                    tone={
                      vehicle.tracker.active
                        ? expiryTone(vehicle.tracker.expiresOn) === "ok"
                          ? "success"
                          : "warn"
                        : "danger"
                    }
                  >
                    {vehicle.tracker.active ? "Tracker live" : "Tracker offline"}
                  </Tag>
                  <ChevronRight />
                </Link>
              );
            })}
          </div>
        </Panel>

        <Panel title="Tracker watch" subtitle="Renewal dates for every tracker">
          <div className="tracker-list">
            {vehicles.map((vehicle) => (
              <div className="tracker-row" key={vehicle.id}>
                <span>
                  <strong>{vehicle.plate}</strong>{" "}
                  <small>
                    {vehicle.tracker.id} · {vehicle.tracker.provider}
                  </small>
                </span>{" "}
                <span className="tracker-expiry">
                  <Tag tone={vehicle.tracker.active ? "success" : "danger"}>
                    {vehicle.tracker.active ? "Active" : "Expired"}
                  </Tag>{" "}
                  <small>{expiryLabel(vehicle.tracker.expiresOn)}</small>
                </span>
              </div>
            ))}
          </div>
          <div className="panel-note">
            <Siren />
            <p>{DEMO_AS_OF_LABEL}. Renewal dates are recorded here; edit them in Compliance.</p>
          </div>
          <Button variant="outline" size="sm" className="panel-button" asChild>
            <Link to="/compliance">
              Open tracker controls
              <ChevronRight />
            </Link>
          </Button>
        </Panel>
      </div>

      {assignFor !== null && (
        <AssignDialog
          open
          defaultDriverId={assignFor}
          defaultKind={assignKind}
          hirePreset={hirePreset}
          onClose={() => {
            setAssignFor(null);
            setHirePreset(undefined);
          }}
          onDone={setNotice}
        />
      )}
      {checkFor !== null && (
        <CheckDialog
          open
          driverId={checkFor}
          onClose={() => setCheckFor(null)}
          onDone={setNotice}
        />
      )}
    </DriverShell>
  );
}
