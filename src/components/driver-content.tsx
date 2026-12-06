import { Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  CarFront,
  Check,
  ChevronRight,
  CircleAlert,
  CircleSlash,
  Link2,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { canOpenRoute, DriverShell, workspaceRoute } from "@/components/driver-shell";
import { useDriverState, verificationLabels } from "@/components/driver-state";
import { EvidencePicker } from "@/components/evidence-picker";
import { Choice, Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import vehicle from "@/assets/driver-vehicle.jpg";
import {
  driverActivity,
  ownerAccount,
  sampleTrips,
  tripSummary,
  type Driver,
  type DriverStatus,
  type OwnerProfile,
  type SampleTrip,
} from "@/lib/driver-sample";
import {
  accountRoleLabel,
  accountRoleScopes,
  accountRoles,
  blacklistMatch,
  cashForDriver,
  employmentFor,
  money,
  roleLabel,
  roleScopes,
  SAMPLE_TODAY,
  todayCheckFor,
  type StaffRole,
} from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";

const statusLabel: Record<DriverStatus, string> = {
  online: "Online",
  offline: "Offline",
  invited: "Invited",
};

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

function TripList({ trips, showDriver = true }: { trips: SampleTrip[]; showDriver?: boolean }) {
  const { drivers } = useDriverState();
  const [selected, setSelected] = useState<SampleTrip | null>(null);
  const driverName = (id: string) =>
    drivers.find((driver) => driver.id === id)?.name ?? "Unassigned";
  return (
    <>
      <div className="trip-list">
        {trips.map((trip) => (
          <Button
            variant="ghost"
            key={trip.id}
            className="ride-row"
            onClick={() => setSelected(trip)}
            aria-label={`View trip ${trip.id}`}
          >
            <span className="ride-icon">
              <CarFront size={18} />
            </span>
            <span className="ride-copy">
              <strong>
                {trip.origin} <span className="text-muted-foreground">→</span> {trip.destination}
              </strong>{" "}
              <small>
                {showDriver ? `${driverName(trip.driverId)} · ` : ""}Yesterday, {trip.time} ·{" "}
                {trip.distance} km
              </small>
            </span>
            <span className="ride-amount">
              ${trip.fare.toFixed(2)}
              <small>Completed</small>
            </span>
            <ChevronRight className="ride-chevron" />
          </Button>
        ))}
      </div>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Trip receipt</DialogTitle>
          <DialogDescription>Trip · {selected?.id}</DialogDescription>
          {selected && (
            <>
              <div className="receipt-route">
                <MapPin />
                <div>
                  <strong>{selected.origin}</strong>
                  <span>to {selected.destination}</span>
                </div>
              </div>
              <div className="receipt-total">${selected.fare.toFixed(2)}</div>
              {[
                ["Status", "Completed"],
                ["Driver", driverName(selected.driverId)],
                ["Driver account", `${selected.driverId} · sub-account`],
                ["Date", "Yesterday"],
                ["Time", selected.time],
                ["Distance", `${selected.distance} km`],
                ["Duration", `${selected.minutes} minutes`],
                ["Payment method", selected.payment],
              ].map(([label, value]) => (
                <div className="profile-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function AddDriverDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded?: (driver: Driver) => void;
}) {
  const { addDriver, vehicles, blacklist } = useDriverState();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleId, setVehicleId] = useState(
    () => vehicles.find((vehicle) => !vehicle.driverId && vehicle.status !== "workshop")?.id ?? "",
  );
  const [seats, setSeats] = useState("4");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const availableVehicles = vehicles.filter(
    (vehicle) => !vehicle.driverId && vehicle.status !== "workshop",
  );

  function reset() {
    setName("");
    setPhone("");
    setVehicleId(
      vehicles.find((vehicle) => !vehicle.driverId && vehicle.status !== "workshop")?.id ?? "",
    );
    setSeats("4");
    setPhoto("");
    setError("");
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogTitle>Add a driver</DialogTitle>
        <DialogDescription>
          Create a driver sub-account under your fleet and link a fleet vehicle. Blacklisted names
          and numbers are blocked.
        </DialogDescription>
        <div className="subaccount-note">
          <Link2 />
          <p>
            <strong>Sub-account of {ownerAccount.id}</strong>
            The driver account is created from your owner account and stays linked to your fleet.
          </p>
        </div>
        <form
          className="profile-form"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmedName = name.trim();
            const trimmedPhone = phone.trim();
            const seatCount = Number(seats);
            if (!trimmedName || !Number.isInteger(seatCount) || seatCount < 1 || seatCount > 8) {
              setError("Add a driver name and 1–8 passenger seats.");
              return;
            }
            const blocked = blacklistMatch(trimmedName, trimmedPhone, blacklist);
            if (blocked) {
              setError(`${blocked.name} is on the recruitment blacklist: ${blocked.reason}`);
              return;
            }
            const driver = addDriver({
              name: trimmedName,
              phone: trimmedPhone || "No phone added",
              vehicleId: vehicleId || null,
              seats: seatCount,
              ...(photo ? { photo } : {}),
            });
            if (!driver) {
              setError("Your role cannot create driver sub-accounts.");
              return;
            }
            reset();
            onClose();
            onAdded?.(driver);
          }}
        >
          <label htmlFor="driver-name">
            Driver name
            <Input
              id="driver-name"
              required
              maxLength={80}
              value={name}
              placeholder="e.g. Nyasha Dube"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label htmlFor="driver-phone">
            Phone number
            <Input
              id="driver-phone"
              type="tel"
              maxLength={30}
              value={phone}
              placeholder="+263 …"
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <label>
            Fleet vehicle
            <Choice
              label="Fleet vehicle"
              value={vehicleId}
              onChange={setVehicleId}
              options={[
                { value: "", label: "No fleet vehicle yet" },
                ...availableVehicles.map((vehicle) => ({
                  value: vehicle.id,
                  label: vehicle.plate,
                })),
              ]}
            />
            {!availableVehicles.length && (
              <small className="text-muted-foreground">
                Every fleet vehicle is linked to a driver. This account stays unlinked until a
                vehicle is free.
              </small>
            )}
          </label>
          <label htmlFor="driver-seats">
            Passenger seats
            <Input
              id="driver-seats"
              type="number"
              min={1}
              max={8}
              required
              value={seats}
              onChange={(event) => setSeats(event.target.value)}
            />
          </label>
          <EvidencePicker
            label="Driver photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Take a photo of the driver or upload one from this device."
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                reset();
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button type="submit">
              <UserPlus />
              Create driver
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditDriverDialog({
  driver,
  onClose,
}: {
  driver: Driver;
  onClose: (message?: string) => void;
}) {
  const { updateDriver, vehicles, blacklist } = useDriverState();
  const [name, setName] = useState(driver.name);
  const [phone, setPhone] = useState(driver.phone === "Not on file" ? "" : driver.phone);
  const [vehicleId, setVehicleId] = useState(driver.vehicleId ?? "");
  const [seats, setSeats] = useState(String(driver.seats));
  const [photo, setPhoto] = useState(driver.photo ?? "");
  const [error, setError] = useState("");
  const availableVehicles = vehicles.filter(
    (vehicle) => !vehicle.driverId || vehicle.driverId === driver.id,
  );

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Edit driver details</DialogTitle>
        <DialogDescription>
          Update the sub-account or move the driver to another fleet vehicle. Changes are logged in
          the audit trail.
        </DialogDescription>
        <form
          className="profile-form"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmedName = name.trim();
            const trimmedPhone = phone.trim();
            const seatCount = Number(seats);
            if (!trimmedName || !Number.isInteger(seatCount) || seatCount < 1 || seatCount > 8) {
              setError("Add a driver name and 1–8 passenger seats.");
              return;
            }
            const blocked = blacklistMatch(trimmedName, trimmedPhone, blacklist);
            if (blocked && blocked.name !== driver.name) {
              setError(`${blocked.name} is on the recruitment blacklist: ${blocked.reason}`);
              return;
            }
            const result = updateDriver(driver.id, {
              name: trimmedName,
              phone: trimmedPhone,
              seats: seatCount,
              vehicleId: vehicleId || null,
              photo,
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(`${trimmedName} updated. ${driver.id} stays linked to ${ownerAccount.id}.`);
          }}
        >
          <label htmlFor="edit-driver-name">
            Driver name
            <Input
              id="edit-driver-name"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label htmlFor="edit-driver-phone">
            Phone number
            <Input
              id="edit-driver-phone"
              type="tel"
              maxLength={30}
              value={phone}
              placeholder="+263 …"
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <label>
            Fleet vehicle
            <Choice
              label="Fleet vehicle"
              value={vehicleId}
              onChange={setVehicleId}
              options={[
                { value: "", label: "No fleet vehicle" },
                ...availableVehicles.map((vehicle) => ({
                  value: vehicle.id,
                  label: vehicle.plate,
                })),
              ]}
            />
          </label>
          <label htmlFor="edit-driver-seats">
            Passenger seats
            <Input
              id="edit-driver-seats"
              type="number"
              min={1}
              max={8}
              required
              value={seats}
              onChange={(event) => setSeats(event.target.value)}
            />
          </label>
          <EvidencePicker
            label="Driver photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Replace the driver photo from the camera or this device."
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => onClose()}>
              Cancel
            </Button>
            <Button type="submit">
              <Check />
              Save changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VerificationRow({ label }: { label: string }) {
  const { verificationDocuments, submitVerificationDocument, removeVerificationDocument } =
    useDriverState();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const submitted = verificationDocuments.find((item) => item.label === label);

  return (
    <div className="verification-row">
      <div className="profile-row">
        <span>{label}</span>
        {submitted ? (
          <strong className="verification-file">
            <Check />
            {submitted.fileName}
          </strong>
        ) : (
          <span className="text-muted-foreground">Not submitted</span>
        )}
      </div>
      <div className="verification-actions">
        <input
          ref={fileInput}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              const result = submitVerificationDocument(label, file.name);
              setError(result.ok ? "" : result.error);
            }
            event.target.value = "";
          }}
        />
        <Button size="sm" variant="outline" onClick={() => fileInput.current?.click()}>
          {submitted ? "Replace" : "Upload"}
        </Button>
        {submitted && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const result = removeVerificationDocument(label);
              setError(result.ok ? "" : result.error);
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Verification({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { verificationDocuments } = useDriverState();
  const complete = verificationDocuments.length === verificationLabels.length;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>Account verification</DialogTitle>
        <DialogDescription>
          {complete
            ? "All fleet documents are on file in this session."
            : `${verificationDocuments.length} of ${verificationLabels.length} fleet documents on file. Upload each document to complete verification.`}
        </DialogDescription>
        <div className="verification-summary">
          <ShieldCheck />
          <div>
            <strong>{complete ? "Verification complete" : "Awaiting fleet documents"}</strong>
            <p>
              {complete
                ? "Business and fleet documents are attached to the owner account."
                : "Upload each document to complete verification."}
            </p>
          </div>
        </div>
        {verificationLabels.map((label) => (
          <VerificationRow key={label} label={label} />
        ))}
        <div className="profile-row">
          <span>Driver accounts</span>
          <span className="text-muted-foreground">Verified individually per sub-account</span>
        </div>
        <div className="dialog-actions">
          <Button onClick={onClose}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DriversPage() {
  const { drivers, vehicles, setDriverStatus, blacklist, employment, activeRole } =
    useDriverState();
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const online = drivers.filter((driver) => driver.status === "online").length;
  const invited = drivers.filter((driver) => driver.status === "invited").length;
  const driverGroups = [
    {
      key: "online",
      label: "Online now",
      caption: "Available for dispatch",
      items: drivers.filter((driver) => driver.status === "online"),
    },
    {
      key: "offline",
      label: "Offline",
      caption: "Not receiving trips",
      items: drivers.filter((driver) => driver.status === "offline"),
    },
    {
      key: "invited",
      label: "Invitations",
      caption: "Waiting for first sign-in",
      items: drivers.filter((driver) => driver.status === "invited"),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <>
      <OpsHeading
        label="Fleet management"
        title="Drivers"
        description="See who is online, who can take a trip, and which invitations still need a driver sign-in."
        action={
          <Button onClick={() => setAdding(true)}>
            <UserPlus />
            Add driver
          </Button>
        }
      />

      {notice && (
        <div className="save-notice fleet-notice" role="status">
          <Check />
          {notice}
        </div>
      )}

      <div className="driver-summary">
        <div>
          <span>Driver accounts</span>
          <strong>{drivers.length}</strong> <small>Linked to {ownerAccount.id}</small>
        </div>
        <div>
          <span>Online now</span>
          <strong>{online}</strong> <small>Accepting trips</small>
        </div>
        <div>
          <span>Invitations</span>
          <strong>{invited}</strong> <small>Awaiting driver sign-in</small>
        </div>
      </div>

      <section className="page-band">
        <div className="section-heading">
          <h2>
            Fleet drivers <span className="count-label">{drivers.length}</span>
          </h2>
          <span className="text-xs text-muted-foreground">Sub-accounts</span>
        </div>
        <div className="chunk-groups">
          {driverGroups.map((group) => (
            <section className="chunk-group roomy plain" key={group.key}>
              <div className="chunk-head">
                <span>
                  <strong>{group.label}</strong>
                  <span className={`group-count ${group.key}`}>{group.items.length}</span>
                </span>
                <small>{group.caption}</small>
              </div>
              <div className="driver-list">
                {group.items.map((driver) => {
                  const activity = driverActivity(driver.id);
                  const warningCount = employmentFor(driver.id, employment)?.warnings.length ?? 0;
                  const linkedVehicle = vehicles.find((item) => item.driverId === driver.id);
                  const parkedInWorkshop =
                    driver.status !== "online" && linkedVehicle?.status === "workshop";
                  return (
                    <div className="driver-row" key={driver.id}>
                      <span className="avatar">
                        {driver.photo ? (
                          <img src={driver.photo} alt={`${driver.name} photo`} />
                        ) : (
                          initialsOf(driver.name)
                        )}
                      </span>
                      <Link
                        to="/drivers/$driverId"
                        params={{ driverId: driver.id }}
                        className="driver-copy"
                      >
                        <strong>{driver.name}</strong>{" "}
                        <small>
                          {driver.id} · Linked to {driver.ownerId}
                          {warningCount > 0 && (
                            <span className="driver-flag">
                              {warningCount} warning{warningCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </small>
                      </Link>
                      <span className="driver-vehicle">
                        <CarFront />
                        <span>
                          {driver.vehicle} · {driver.seats} seats
                        </span>
                      </span>
                      <span className="driver-activity">
                        <strong>${activity.fare.toFixed(2)}</strong>{" "}
                        <small>
                          {activity.trips} {activity.trips === 1 ? "trip" : "trips"} yesterday
                        </small>
                      </span>
                      <span className={`driver-status ${driver.status}`}>
                        <span className="status-dot" />
                        {statusLabel[driver.status]}
                      </span>
                      <Switch
                        checked={driver.status === "online"}
                        disabled={driver.status === "invited" || parkedInWorkshop}
                        aria-label={`${driver.name} availability`}
                        title={
                          driver.status === "invited"
                            ? "Invitation pending"
                            : parkedInWorkshop
                              ? `${linkedVehicle?.plate ?? "Vehicle"} is in the workshop`
                              : undefined
                        }
                        onCheckedChange={(value) =>
                          setDriverStatus(driver.id, value ? "online" : "offline")
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </section>

      <Panel
        title="Do not recruit"
        subtitle="Recruitment blacklist checked before a new sub-account is created"
        action={
          canOpenRoute(activeRole, "/team") ? (
            <Button variant="ghost" size="sm" asChild>
              <Link to="/team">
                Manage blacklist
                <ChevronRight />
              </Link>
            </Button>
          ) : undefined
        }
      >
        <div className="watch-list">
          {blacklist.map((entry) => (
            <div className="watch-row" key={entry.id}>
              <span className="watch-mark">
                <CircleSlash />
              </span>
              <span>
                <strong>{entry.name}</strong>{" "}
                <small>
                  {entry.phone} · {entry.reason}
                </small>
              </span>
              <Tag tone="danger">{entry.status}</Tag>
            </div>
          ))}
          {!blacklist.length && (
            <div className="empty-state compact">
              <CircleSlash />
              <h3>No blacklisted drivers</h3>
              <p>Drivers you block from re-recruitment will appear here.</p>
            </div>
          )}
        </div>
        <p className="muted-copy">
          Blacklisted drivers stay on file so the same driver is not recruited twice.
        </p>
      </Panel>

      <AddDriverDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(driver) =>
          setNotice(`Driver account created for ${driver.name} and linked to ${ownerAccount.id}.`)
        }
      />
    </>
  );
}

function DepartureDialog({
  driver,
  owed,
  onClose,
}: {
  driver: Driver;
  owed: number;
  onClose: () => void;
}) {
  const { recordDeparture } = useDriverState();
  const navigate = useNavigate();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Record {driver.name} leaving the fleet</DialogTitle>
        <DialogDescription>
          Closes the sub-account for {driver.id}, unlinks {driver.vehicle}, and keeps the employment
          record for future recruitment checks.
        </DialogDescription>
        {owed > 0 && (
          <p className="form-error" role="alert">
            {money(owed)} in cash is still unbanked. Closing the account keeps the balance on the
            cash ledger — settle it from Money.
          </p>
        )}
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!reason.trim()) {
              setError("Add the reason for leaving.");
              return;
            }
            recordDeparture({ driverId: driver.id, reason: reason.trim(), endedOn: SAMPLE_TODAY });
            onClose();
            navigate({ to: "/drivers" });
          }}
        >
          <Field
            label="Reason for leaving"
            hint="Stored with the last day, vehicle stints, warnings, and cash history."
          >
            <Input
              value={reason}
              maxLength={160}
              placeholder="Resigned, dismissed, moved to another fleet…"
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <Button type="submit" variant="destructive">
            <LogOut />
            Close sub-account
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DriverAccountPage({ driverId }: { driverId: string }) {
  const { drivers, setDriverStatus, profile, cashRecords, checks, vehicles, employment } =
    useDriverState();
  const [departing, setDeparting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const driver = drivers.find((item) => item.id === driverId);

  if (!driver) {
    return (
      <>
        <div className="empty-state">
          <UsersRound />
          <h3>Driver account not found</h3>
          <p>This sub-account is not linked to your fleet.</p>
          <Button variant="outline" asChild>
            <Link to="/drivers">Back to drivers</Link>
          </Button>
        </div>
      </>
    );
  }

  const activity = driverActivity(driver.id);
  const trips = sampleTrips.filter((trip) => trip.driverId === driver.id);
  const summary = tripSummary(trips);
  const invited = driver.status === "invited";
  const record = employmentFor(driver.id, employment);
  const vehicle = vehicles.find((item) => item.driverId === driver.id);
  const cash = cashForDriver(driver.id, cashRecords);
  const owed = cash
    .filter((entry) => entry.status !== "banked")
    .reduce((total, entry) => total + entry.amount, 0);
  const driverChecks = checks.filter((check) => check.driverId === driver.id);
  const todayCheck = todayCheckFor(driver.id, checks);
  const parkedInWorkshop = driver.status !== "online" && vehicle?.status === "workshop";
  const currentStint = record?.vehicles.find((stint) => !stint.to) ?? record?.vehicles.at(-1);
  const recordStatus =
    record?.status === "left"
      ? "Left the fleet"
      : record?.status === "probation"
        ? "Probation"
        : "Active";

  return (
    <>
      <OpsHeading
        label="Driver account"
        title={driver.name}
        description={`${driver.id} · Check availability, verification, cash, and today’s safety state before assigning the next trip.`}
        action={
          <div className="heading-actions">
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil />
              Edit details
            </Button>
            <Button variant="outline" asChild>
              <Link to="/chat/$contactId" params={{ contactId: driver.id }}>
                <MessageCircle />
                Message
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link to="/drivers">
                <ArrowLeft />
                All drivers
              </Link>
            </Button>
          </div>
        }
      />
      {notice && (
        <div className="save-notice fleet-notice" role="status">
          <Check />
          {notice}
        </div>
      )}
      {(invited || !todayCheck || owed > 0 || (record?.warnings.length ?? 0) > 0) && (
        <Notice tone="warn">
          <CircleAlert />
          Decision first:{" "}
          {[
            invited ? "invitation not accepted" : null,
            !todayCheck ? "no pre-trip check today" : null,
            todayCheck?.result === "blocked" ? "pre-trip check blocked this driver" : null,
            owed > 0 ? `${money(owed)} cash not banked` : null,
            record?.warnings.length
              ? `${record.warnings.length} warning${record.warnings.length === 1 ? "" : "s"} on file`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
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
              <p className="profile-identity-meta">
                {driver.id} · Sub-account of {profile.fleet}
              </p>
              <span className={`driver-status ${driver.status}`}>
                <span className="status-dot" />
                {statusLabel[driver.status]}
              </span>
            </div>
          </div>

          <h3 className="subsection-title">Account</h3>
          {[
            [
              "Linked owner",
              profile.fleet === profile.name ? profile.name : `${profile.name} · ${profile.fleet}`,
            ],
            ["Owner account ID", ownerAccount.id],
            ["Driver account ID", driver.id],
            ["Phone", driver.phone],
            ["Vehicle", driver.vehicle],
            ["Passenger seats", String(driver.seats)],
            ["Rating", driver.rating === null ? "No ratings yet" : driver.rating.toFixed(1)],
            ["Joined the fleet", driver.joined],
          ].map(([label, value]) => (
            <div className="profile-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}

          <div className="account-availability">
            <div>
              <strong>Availability</strong>{" "}
              <small>
                {invited
                  ? "Invitation pending · not active yet"
                  : parkedInWorkshop
                    ? `${vehicle?.plate ?? "Vehicle"} is in the workshop · driver stood down`
                    : driver.status === "online"
                      ? "Online · receiving trips"
                      : "Offline · not receiving trips"}
              </small>
            </div>
            <Switch
              checked={driver.status === "online"}
              disabled={invited || parkedInWorkshop}
              aria-label={`${driver.name} availability`}
              title={
                parkedInWorkshop ? `${vehicle?.plate ?? "Vehicle"} is in the workshop` : undefined
              }
              onCheckedChange={(value) => setDriverStatus(driver.id, value ? "online" : "offline")}
            />
          </div>

          <div className="verification-summary">
            <ShieldCheck />
            <div>
              <strong>Driver verification</strong>
              <p>
                {invited
                  ? "Invitation is pending. Ask the driver to sign in and finish verification."
                  : "No verification is on file in this session. Review the documents or ask the driver for an update."}
              </p>
            </div>
            {invited ? (
              <Button size="sm" variant="outline" asChild>
                <Link to="/chat/$contactId" params={{ contactId: driver.id }}>
                  <MessageCircle />
                  Message driver
                </Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" asChild>
                <Link to="/compliance">
                  <ShieldCheck />
                  Review documents
                </Link>
              </Button>
            )}
          </div>

          {invited && (
            <div className="subaccount-note driver-invite-note">
              <Link2 />
              <p>
                <strong>Invitation pending</strong>
                The account is already linked to {ownerAccount.id}. Availability unlocks once the
                driver signs in.
              </p>
            </div>
          )}

          <div className="section-heading employment-heading">
            <h3 className="subsection-title">Employment record</h3>
            {record?.status !== "left" && (
              <Button size="sm" variant="ghost" onClick={() => setDeparting(true)}>
                <LogOut />
                Record departure
              </Button>
            )}
          </div>
          {(
            [
              ["Started with the fleet", formatDay(record?.startedOn ?? "Invitation sent")],
              ["Status", recordStatus],
              ...(record?.endedOn ? [["Last day", formatDay(record.endedOn)]] : []),
              ...(record?.leftReason ? [["Reason for leaving", record.leftReason]] : []),
              ["Vehicle operated", vehicle ? vehicle.plate : driver.vehicle],
              [
                "Days with this vehicle",
                currentStint
                  ? `${currentStint.days} days${currentStint.to ? "" : " and counting"}`
                  : "Not assigned yet",
              ],
              ["Cash position", owed ? `${money(owed)} not banked` : "Cash clear"],
              ["Warnings on file", String(record?.warnings.length ?? 0)],
            ] as [string, string][]
          ).map(([label, value]) => (
            <div className="profile-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}

          <div className="employment-stints">
            <span className="employment-stints-label">
              Vehicles operated · {record?.vehicles.length ?? 0} stint
              {(record?.vehicles.length ?? 0) === 1 ? "" : "s"}
            </span>
            {record?.vehicles.length ? (
              record.vehicles.map((stint) => {
                const operated = vehicles.find((item) => item.id === stint.vehicleId);
                return (
                  <div className="profile-row" key={`${stint.vehicleId}-${stint.from}`}>
                    <span>
                      {operated?.plate ?? stint.vehicleId} · {formatDay(stint.from)}
                      {stint.to ? ` – ${formatDay(stint.to)}` : " – current"}
                    </span>
                    <strong>{stint.days} days</strong>
                  </div>
                );
              })
            ) : (
              <p className="muted-copy">No vehicle stint recorded yet.</p>
            )}
          </div>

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
                    {warning.severity[0]!.toUpperCase() + warning.severity.slice(1)}
                  </Tag>
                </div>
              ))
            ) : (
              <p className="muted-copy">No warnings. Safety and cash conduct are clear.</p>
            )}
          </div>
        </section>

        <div className="profile-aside">
          <section>
            <div className="section-heading">
              <h2>Yesterday</h2>
              <span className="text-xs text-muted-foreground">Activity</span>
            </div>
            {[
              ["Fares", `$${activity.fare.toFixed(2)}`],
              ["Completed trips", String(activity.trips)],
              ["Distance", `${summary.distance.toFixed(1)} km`],
              ["Time on the road", `${summary.minutes} min`],
            ].map(([label, value]) => (
              <div className="profile-row" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </section>

          <section>
            <div className="section-heading">
              <h2>Account access</h2>
              <span className="text-xs text-muted-foreground">Sub-account</span>
            </div>
            {[
              ["Sign-in", invited ? "Invitation pending" : "Active"],
              ["Driver view", "Own trips and earnings"],
              ["Owner oversight", "Full fleet visibility"],
            ].map(([label, value]) => (
              <div className="profile-row" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
            <div className="earnings-note">
              <ShieldCheck />
              <p>
                The driver view covers this driver’s trips and earnings. Fleet oversight stays in
                the owner workspace.
              </p>
            </div>
          </section>

          <Panel
            title="Cash ledger"
            subtitle="Written up by the driver · settles to the company account"
            action={<Tag tone={owed ? "warn" : "success"}>{owed ? money(owed) : "Clear"}</Tag>}
          >
            <div className="mini-record-list">
              {cash.length ? (
                cash.slice(0, 4).map((entry) => (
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
                          : entry.status === "overdue"
                            ? "danger"
                            : "warn"
                      }
                    >
                      {entry.status}
                    </Tag>
                  </div>
                ))
              ) : (
                <p className="muted-copy">No cash recorded for this driver.</p>
              )}
            </div>
            <Button variant="ghost" size="sm" className="panel-button" asChild>
              <Link to="/money">
                Open Money
                <ChevronRight />
              </Link>
            </Button>
          </Panel>

          <Panel
            title="Safety & sobriety"
            subtitle="Pre-trip checks recorded before duty"
            action={
              <Tag
                tone={
                  todayCheck ? (todayCheck.result === "cleared" ? "success" : "danger") : "warn"
                }
              >
                {todayCheck ? "Checked today" : "No check today"}
              </Tag>
            }
          >
            <div className="mini-record-list">
              {driverChecks.slice(0, 4).map((check) => (
                <div className="mini-record-row" key={check.id}>
                  <span>
                    <strong>
                      {check.sobriety === "pass" ? "Sobriety pass" : "Sobriety fail"}
                      {check.reading !== undefined ? ` (${check.reading.toFixed(2)}%)` : ""} ·{" "}
                      {formatDay(check.date)}
                    </strong>{" "}
                    <small>
                      {check.vehicleId} · {check.by}
                    </small>
                    {check.note && <small>{check.note}</small>}
                  </span>
                  <Tag tone={check.result === "cleared" ? "success" : "danger"}>{check.result}</Tag>
                </div>
              ))}
              {!driverChecks.length && <p className="muted-copy">No safety checks recorded yet.</p>}
            </div>
            <Button variant="ghost" size="sm" className="panel-button" asChild>
              <Link to="/dispatch">
                Run a check
                <ChevronRight />
              </Link>
            </Button>
          </Panel>
        </div>
      </div>

      <section className="page-band account-trips">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Trip history</p>
            <h2>{driver.name.split(" ")[0]}’s trips</h2>
          </div>
          <span className="text-xs text-muted-foreground">{trips.length} records</span>
        </div>
        {trips.length ? (
          <TripList trips={trips} showDriver={false} />
        ) : (
          <div className="empty-state compact">
            <CarFront />
            <h3>No trips yet</h3>
            <p>Completed trips for this driver will appear here.</p>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dispatch">Open dispatch</Link>
            </Button>
          </div>
        )}
      </section>

      {departing && (
        <DepartureDialog driver={driver} owed={owed} onClose={() => setDeparting(false)} />
      )}
      {editing && (
        <EditDriverDialog
          driver={driver}
          onClose={(message) => {
            setEditing(false);
            if (message) setNotice(message);
          }}
        />
      )}
    </>
  );
}

export function ProfilePage() {
  const {
    profile,
    setProfile,
    drivers,
    initials,
    staff,
    partners,
    activeRole,
    switchRole,
    setStaffRole,
    actingDriverId,
    setActingDriver,
    verificationDocuments,
  } = useDriverState();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [fleet, setFleet] = useState(profile.fleet);
  const [city, setCity] = useState(profile.city);
  const [saved, setSaved] = useState(false);
  const [roleNotice, setRoleNotice] = useState("");
  const [verification, setVerification] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [draftPhoto, setDraftPhoto] = useState("");
  const navigate = useNavigate();
  const featured = drivers[0] ?? null;
  const canManageRoles = can(activeRole, "settings.manage");
  const canEditProfile = can(activeRole, "settings.manage");
  const verificationComplete = verificationDocuments.length === verificationLabels.length;

  function edit() {
    setName(profile.name);
    setFleet(profile.fleet);
    setCity(profile.city);
    setEditing(true);
    setSaved(false);
  }

  function openPhoto() {
    setDraftPhoto(profile.photo ?? "");
    setPhotoOpen(true);
  }

  function savePhoto() {
    if (draftPhoto) {
      setProfile({ ...profile, photo: draftPhoto });
    } else {
      const cleared: OwnerProfile = {
        name: profile.name,
        fleet: profile.fleet,
        city: profile.city,
      };
      setProfile(cleared);
    }
    setPhotoOpen(false);
    setSaved(true);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Fleet account & vehicles"
        title="Fleet profile"
        description="Account identity, the role this device acts as, linked drivers, and sample vehicle media."
        action={
          canEditProfile ? (
            <Button variant="outline" onClick={edit}>
              <Pencil />
              Edit profile
            </Button>
          ) : undefined
        }
      />
      {saved && (
        <div className="save-notice" role="status">
          <Check />
          Fleet profile updated.
        </div>
      )}
      <div className="profile-layout">
        <section>
          <div className="profile-identity">
            <button
              type="button"
              className="avatar avatar-owner"
              aria-label={profile.photo ? "Change profile photo" : "Add profile photo"}
              title={profile.photo ? "Change profile photo" : "Add profile photo"}
              onClick={openPhoto}
            >
              {profile.photo ? (
                <img src={profile.photo} alt={`${profile.name} profile`} />
              ) : (
                initials
              )}
              <span className="avatar-edit-badge">
                <Camera />
              </span>
            </button>
            <div>
              <h2>{profile.name}</h2>
              <p>
                {profile.fleet} · {accountRoleLabel[activeRole]}
              </p>
              <span className="profile-identity-actions">
                <span className="status-pill">{accountRoleLabel[activeRole]} account</span>
                <button type="button" className="profile-photo-link" onClick={openPhoto}>
                  <Camera />
                  {profile.photo ? "Change photo" : "Add photo"}
                </button>
              </span>
            </div>
          </div>

          <h3 className="subsection-title">Owner information</h3>
          {[
            ["Full name", profile.name],
            ["Fleet name", profile.fleet],
            ["City", profile.city],
            ["Role", accountRoleLabel[activeRole]],
            ["Owner account ID", ownerAccount.id],
            ["Linked drivers", `${drivers.length} sub-accounts`],
            [
              "Account verification",
              verificationComplete
                ? "Complete"
                : `${verificationDocuments.length} of ${verificationLabels.length} documents on file`,
            ],
          ].map(([label, value]) => (
            <div className="profile-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}

          <h3 className="subsection-title">Drivers linked to this account</h3>
          <div className="linked-drivers">
            {drivers.map((driver) => {
              const body = (
                <>
                  <span className="avatar">
                    {driver.photo ? (
                      <img src={driver.photo} alt={`${driver.name} photo`} />
                    ) : (
                      initialsOf(driver.name)
                    )}
                  </span>
                  <span>
                    <strong>{driver.name}</strong>{" "}
                    <small>
                      {driver.id} · {statusLabel[driver.status]}
                    </small>
                  </span>
                </>
              );
              return canOpenRoute(activeRole, "/drivers") ? (
                <Link
                  to="/drivers/$driverId"
                  params={{ driverId: driver.id }}
                  className="linked-driver"
                  key={driver.id}
                >
                  {body}
                  <ChevronRight />
                </Link>
              ) : (
                <div className="linked-driver" key={driver.id}>
                  {body}
                </div>
              );
            })}
          </div>

          <div className="verification-summary">
            <ShieldCheck />
            <div>
              <strong>
                {verificationComplete
                  ? "Fleet verification complete"
                  : "Fleet verification required"}
              </strong>
              <p>
                {verificationComplete
                  ? "Business and fleet documents are on file in this session."
                  : "Business and fleet documents have not been submitted."}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={
                verificationComplete
                  ? "View verification documents"
                  : "View verification requirements"
              }
              onClick={() => setVerification(true)}
            >
              <ArrowUpRight />
            </Button>
          </div>
        </section>

        <section className="profile-vehicle">
          <div className="section-heading">
            <div>
              <h2>Fleet vehicle</h2>
              <span className="ops-panel-subtitle">
                Sample media · linked driver details apply to this session
              </span>
            </div>
            <Tag tone="neutral">Sample image</Tag>
          </div>
          <img
            src={vehicle}
            width={1024}
            height={640}
            loading="lazy"
            alt="Sample photo of a white Toyota Corolla"
            className="vehicle-image"
          />
          {[
            ["Vehicle", featured?.vehicle ?? "No vehicle assigned"],
            ["Assigned driver", featured?.name ?? "Unassigned"],
            ["Category", "Sedan · sample"],
            ["Passenger seats", String(featured?.seats ?? 4)],
            ["Vehicle record", "Linked sample record"],
          ].map(([label, value]) => (
            <div className="profile-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </section>
      </div>

      <section className="profile-roles" aria-labelledby="roles-title">
        <div className="section-heading">
          <div>
            <h2 id="roles-title">Roles & access</h2>
            <span className="ops-panel-subtitle">
              The app bar shows this active role. Switching here opens that workspace and updates
              the app bar.
            </span>
          </div>
          <ShieldCheck className="text-muted-foreground" />
        </div>

        {roleNotice && (
          <div className="save-notice" role="status">
            <Check />
            {roleNotice}
          </div>
        )}

        <div className="role-switcher" role="group" aria-label="Switch signed-in role">
          {accountRoles.map((role) => (
            <button
              key={role}
              type="button"
              className={`role-option ${activeRole === role ? "active" : ""}`}
              aria-pressed={activeRole === role}
              onClick={() => {
                const target = workspaceRoute(role);
                switchRole(role);
                navigate({ to: target });
              }}
            >
              <strong>{accountRoleLabel[role]}</strong> <small>{accountRoleScopes[role][0]}</small>
            </button>
          ))}
        </div>

        <div className="role-scope-row">
          <span>Active scope</span>
          <div className="scope-chips">
            {accountRoleScopes[activeRole].map((scope) => (
              <span key={scope}>{scope}</span>
            ))}
          </div>
        </div>

        <h3 className="subsection-title">Account roles</h3>
        <div className="role-accounts">
          <div className="role-account-row">
            <span className="avatar">{initials}</span>
            <span className="role-account-copy">
              <strong>{profile.name}</strong>{" "}
              <small>{ownerAccount.id} · always signs in as Owner</small>
            </span>
            <Tag tone="accent">Owner</Tag>
          </div>

          {staff.map((member) => (
            <div className="role-account-row" key={member.id}>
              <span className="avatar">{initialsOf(member.name)}</span>
              <span className="role-account-copy">
                <strong>{member.name}</strong>{" "}
                <small>
                  {member.id} · {member.status === "invited" ? "Invitation pending" : "Active"} ·{" "}
                  {member.scopes.join(" · ")}
                </small>
              </span>
              <Select
                value={member.role}
                disabled={!canManageRoles}
                onValueChange={(value) => {
                  const role = value as StaffRole;
                  const result = setStaffRole(member.id, role);
                  setRoleNotice(
                    result.ok
                      ? `${member.name} now has ${roleLabel[role]} access · ${roleScopes[role].join(", ")}.`
                      : result.error,
                  );
                }}
              >
                <SelectTrigger
                  className="role-select"
                  aria-label={`Role for ${member.name}: ${roleLabel[member.role]}`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(roleLabel) as StaffRole[]).map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabel[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}

          <div className="role-account-row">
            <span className="avatar">{drivers.length}</span>
            <span className="role-account-copy">
              <strong>Driver sub-accounts</strong>{" "}
              <small>
                {drivers.length} linked drivers · driver app opens as{" "}
                {drivers.find((driver) => driver.id === actingDriverId)?.name ?? "no driver"}
              </small>
            </span>
            <Select
              value={actingDriverId}
              disabled={!canManageRoles || !drivers.length}
              onValueChange={(value) => {
                setActingDriver(value);
                const chosen = drivers.find((driver) => driver.id === value);
                setRoleNotice(
                  chosen
                    ? `Driver app now previews ${chosen.name} · ${chosen.vehicle}.`
                    : "Choose a driver to preview.",
                );
              }}
            >
              <SelectTrigger
                className="role-select"
                aria-label={`Driver account to preview: ${drivers.find((driver) => driver.id === actingDriverId)?.name ?? "Choose driver"}`}
              >
                <SelectValue placeholder="Choose driver" />
              </SelectTrigger>
              <SelectContent>
                {drivers.map((driver) => (
                  <SelectItem key={driver.id} value={driver.id}>
                    {driver.name} · {driver.vehicle}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {canOpenRoute(activeRole, "/driver") && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/driver">
                  Open
                  <ChevronRight />
                </Link>
              </Button>
            )}
            <Tag tone="success">Driver</Tag>
          </div>

          <div className="role-account-row">
            <span className="avatar">{partners.length}</span>
            <span className="role-account-copy">
              <strong>Partner accounts</strong>{" "}
              <small>
                {partners.length} client, supplier, and workshop sign-ins · set by account type
              </small>
            </span>
            <Tag tone="neutral">Partner</Tag>
          </div>
        </div>

        <div className="panel-note">
          <ShieldCheck />
          <p>
            {canManageRoles
              ? "Role switches are recorded in the audit log with the scopes they unlock. Driver logins follow vehicle assignment — record a departure to remove one. Partner roles come from their account type in Team."
              : "Only the Owner or an Admin can change another account’s role. Switch back to Owner above to edit roles."}
          </p>
        </div>
      </section>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogTitle>Edit fleet profile</DialogTitle>
          <DialogDescription>Update your fleet name, city and contact details.</DialogDescription>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim() || !fleet.trim() || !city.trim()) return;
              setProfile({ ...profile, name: name.trim(), fleet: fleet.trim(), city: city.trim() });
              setEditing(false);
              setSaved(true);
            }}
            className="profile-form"
          >
            <label htmlFor="owner-name">
              Full name
              <Input
                id="owner-name"
                aria-label="Full name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label htmlFor="owner-fleet">
              Fleet name
              <Input
                id="owner-fleet"
                aria-label="Fleet name"
                required
                maxLength={60}
                value={fleet}
                onChange={(event) => setFleet(event.target.value)}
              />
            </label>
            <label htmlFor="owner-city">
              City
              <Input
                id="owner-city"
                aria-label="City"
                required
                maxLength={60}
                value={city}
                onChange={(event) => setCity(event.target.value)}
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim() || !fleet.trim() || !city.trim()}>
                <Check />
                Save changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={photoOpen} onOpenChange={setPhotoOpen}>
        <DialogContent>
          <DialogTitle>Profile photo</DialogTitle>
          <DialogDescription>Shown in the top bar and on your owner account.</DialogDescription>
          <EvidencePicker
            label="Photo"
            value={draftPhoto || undefined}
            onChange={setDraftPhoto}
            hint="Use the camera on your phone or pick a photo from this device."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setPhotoOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={savePhoto}>
              <Check />
              Save photo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Verification open={verification} onClose={() => setVerification(false)} />
    </DriverShell>
  );
}
