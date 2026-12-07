import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Battery,
  CarFront,
  Check,
  ChevronRight,
  CircleAlert,
  FileCheck2,
  Fuel,
  Gauge,
  Navigation,
  Pencil,
  Plus,
  Receipt,
  Satellite,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { canOpenRoute } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { EvidencePicker, AttachmentLink } from "@/components/evidence-picker";
import {
  Choice,
  ConfirmDialog,
  Field,
  Metric,
  Notice,
  OpsHeading,
  Panel,
  Tag,
} from "@/components/ops-ui";
import {
  addDays,
  daysUntil,
  documentsFor,
  expiryLabel,
  expiryTagTone,
  expiryTone,
  money,
  openFaults,
  SAMPLE_TODAY,
  serviceState,
  todayCheckFor,
  type ArrestRecord,
  type ComplianceDocument,
  type Vehicle,
  type VehicleAsset,
} from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";
import { estimateTrip, pointForPlace } from "@/lib/road-route";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function nextYear(iso: string) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

function vehicleTone(vehicle: Vehicle) {
  if (vehicle.status === "workshop") return "danger" as const;
  if (vehicle.status === "idle") return "neutral" as const;
  return "success" as const;
}

function vehicleStatusLabel(vehicle: Vehicle) {
  if (vehicle.status === "workshop") return "In workshop";
  if (vehicle.status === "idle") return "Parked";
  return "On road";
}

type FieldKey =
  | "form"
  | "expiresOn"
  | "odometer"
  | "garage"
  | "cost"
  | "description"
  | "supplier"
  | "title"
  | "estimate"
  | "reference"
  | "offence"
  | "fine"
  | "plate"
  | "year"
  | "seats"
  | "trackerExpiresOn"
  | "driverId"
  | "litres"
  | "station";

type FieldErrors = Partial<Record<FieldKey, string>>;

function errorFieldFor(message: string): FieldKey {
  const text = message.toLowerCase();
  if (text.includes("plate")) return "plate";
  if (text.includes("seat")) return "seats";
  if (text.includes("odometer")) return "odometer";
  if (text.includes("litre")) return "litres";
  if (text.includes("station")) return "station";
  if (text.includes("cost") || text.includes("fine") || text.includes("price")) return "cost";
  if (text.includes("driver")) return "driverId";
  if (text.includes("tracker")) return "trackerExpiresOn";
  return "form";
}

export function RenewDialog({
  document,
  onClose,
}: {
  document: ComplianceDocument;
  onClose: (saved: boolean) => void;
}) {
  const { renewDocument } = useDriverState();
  const [expiresOn, setExpiresOn] = useState(nextYear(document.expiresOn));
  const [photo, setPhoto] = useState(document.photo ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Record renewal</DialogTitle>
        <DialogDescription>
          {document.kind} · {document.reference} · {document.issuer}
        </DialogDescription>
        <div className="profile-row">
          <span>Current expiry</span>
          <strong>{formatDate(document.expiresOn)}</strong>
        </div>
        <Field
          label="New expiry date"
          hint={fieldErrors.expiresOn ?? "Use the date printed on the renewed document."}
        >
          <Input
            type="date"
            value={expiresOn}
            min={SAMPLE_TODAY}
            aria-invalid={Boolean(fieldErrors.expiresOn)}
            onChange={(event) => {
              setExpiresOn(event.target.value);
              setFieldErrors({});
            }}
          />
        </Field>
        <EvidencePicker
          label="Photo of the new document"
          hint="Photograph the sticker or certificate so the renewal is on file."
          value={photo || undefined}
          onChange={setPhoto}
        />
        {fieldErrors.form && (
          <p className="form-error" role="alert">
            {fieldErrors.form}
          </p>
        )}
        <Button
          onClick={() => {
            if (!expiresOn || daysUntil(expiresOn) < 0) {
              setFieldErrors({
                expiresOn: "Choose today or a later date. The current expiry has already passed.",
              });
              return;
            }
            renewDocument(document.id, expiresOn, photo || undefined);
            onClose(true);
          }}
        >
          <Check />
          Save renewal
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ServiceDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { logService } = useDriverState();
  const [date, setDate] = useState(SAMPLE_TODAY);
  const [odometer, setOdometer] = useState(String(vehicle.odometer));
  const [garage, setGarage] = useState(vehicle.service.garage);
  const [cost, setCost] = useState("65");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Log a service</DialogTitle>
        <DialogDescription>{vehicle.plate}</DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const km = Number(odometer);
            const price = Number(cost);
            const nextErrors: FieldErrors = {};
            if (!garage.trim()) nextErrors.garage = "Enter the garage that did the work.";
            if (!odometer.trim() || !Number.isFinite(km) || km < 0)
              nextErrors.odometer = "Enter the odometer in km as a number, 0 or more.";
            if (!cost.trim() || !Number.isFinite(price) || price < 0)
              nextErrors.cost = "Enter the service cost in USD, 0 or more.";
            setFieldErrors(nextErrors);
            if (Object.keys(nextErrors).length) return;
            logService({
              vehicleId: vehicle.id,
              date,
              odometer: km,
              garage: garage.trim(),
              cost: price,
              note,
              ...(photo ? { photo, photoName } : {}),
            });
            onClose();
          }}
        >
          <div className="ops-form-row">
            <Field label="Service date">
              <Input
                type="date"
                value={date}
                max={SAMPLE_TODAY}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
            <Field
              label="Odometer · km"
              hint={fieldErrors.odometer ?? "Must be at least the last recorded reading."}
            >
              <Input
                type="number"
                min={0}
                value={odometer}
                aria-invalid={Boolean(fieldErrors.odometer)}
                onChange={(event) => {
                  setOdometer(event.target.value);
                  setFieldErrors((current) => ({ ...current, odometer: "" }));
                }}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Garage" hint={fieldErrors.garage ?? ""}>
              <Input
                value={garage}
                maxLength={60}
                aria-invalid={Boolean(fieldErrors.garage)}
                onChange={(event) => {
                  setGarage(event.target.value);
                  setFieldErrors((current) => ({ ...current, garage: "" }));
                }}
              />
            </Field>
            <Field label="Cost · USD" hint={fieldErrors.cost ?? ""}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={cost}
                aria-invalid={Boolean(fieldErrors.cost)}
                onChange={(event) => {
                  setCost(event.target.value);
                  setFieldErrors((current) => ({ ...current, cost: "" }));
                }}
              />
            </Field>
          </div>
          <Field label="Work done">
            <Input
              value={note}
              maxLength={120}
              placeholder="e.g. 5,000 km service · oil, filters"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Invoice or receipt"
            allowFiles
            value={photo || undefined}
            name={photoName || undefined}
            onChange={(value, fileName) => {
              setPhoto(value);
              setPhotoName(fileName);
            }}
            hint="Photograph the invoice or upload the PDF from the garage."
          />
          {fieldErrors.form && (
            <p className="form-error" role="alert">
              {fieldErrors.form}
            </p>
          )}
          <Button type="submit">
            <Wrench />
            Save service record
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssetDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { addAsset } = useDriverState();
  const [kind, setKind] = useState<VehicleAsset["kind"]>("Tyres");
  const [description, setDescription] = useState("");
  const [fittedOn, setFittedOn] = useState(SAMPLE_TODAY);
  const [cost, setCost] = useState("");
  const [supplier, setSupplier] = useState("");
  const [detail, setDetail] = useState("");
  const [receipt, setReceipt] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Record a vehicle purchase</DialogTitle>
        <DialogDescription>{vehicle.plate} · tyres, battery, or parts</DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const price = Number(cost);
            const nextErrors: FieldErrors = {};
            if (!description.trim())
              nextErrors.description = "Describe the item bought, including the size or part.";
            if (!supplier.trim()) nextErrors.supplier = "Enter the supplier who sold it.";
            if (!cost.trim() || !Number.isFinite(price) || price <= 0)
              nextErrors.cost = "Enter a cost above zero in USD.";
            setFieldErrors(nextErrors);
            if (Object.keys(nextErrors).length) return;
            addAsset({
              vehicleId: vehicle.id,
              kind,
              description: description.trim(),
              fittedOn,
              cost: price,
              supplier: supplier.trim(),
              detail: detail.trim() || "Fitted by the fleet workshop",
              ...(receipt ? { receipt, receiptName } : {}),
            });
            onClose();
          }}
        >
          <div className="ops-form-row">
            <Field label="Item type">
              <Choice
                label="Item type"
                value={kind}
                onChange={(value) => setKind(value as VehicleAsset["kind"])}
                options={[
                  { value: "Tyres", label: "Tyres" },
                  { value: "Battery", label: "Battery" },
                  { value: "Parts", label: "Parts" },
                ]}
              />
            </Field>
            <Field label="Fitted on">
              <Input
                type="date"
                value={fittedOn}
                max={SAMPLE_TODAY}
                onChange={(event) => setFittedOn(event.target.value)}
              />
            </Field>
          </div>
          <Field label="What was bought" hint={fieldErrors.description ?? ""}>
            <Input
              value={description}
              maxLength={80}
              placeholder="e.g. 4 × Dunlop 175/65 R14"
              aria-invalid={Boolean(fieldErrors.description)}
              onChange={(event) => {
                setDescription(event.target.value);
                setFieldErrors((current) => ({ ...current, description: "" }));
              }}
            />
          </Field>
          <div className="ops-form-row">
            <Field label="Supplier" hint={fieldErrors.supplier ?? ""}>
              <Input
                value={supplier}
                maxLength={60}
                placeholder="e.g. Tyre City"
                aria-invalid={Boolean(fieldErrors.supplier)}
                onChange={(event) => {
                  setSupplier(event.target.value);
                  setFieldErrors((current) => ({ ...current, supplier: "" }));
                }}
              />
            </Field>
            <Field label="Cost · USD" hint={fieldErrors.cost ?? ""}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={cost}
                aria-invalid={Boolean(fieldErrors.cost)}
                onChange={(event) => {
                  setCost(event.target.value);
                  setFieldErrors((current) => ({ ...current, cost: "" }));
                }}
              />
            </Field>
          </div>
          <Field label="Detail">
            <Input
              value={detail}
              maxLength={100}
              placeholder="Tread depth, position, warranty, part number"
              onChange={(event) => setDetail(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Receipt or invoice"
            allowFiles
            value={receipt || undefined}
            name={receiptName || undefined}
            onChange={(value, fileName) => {
              setReceipt(value);
              setReceiptName(fileName);
            }}
            hint="Photograph the receipt or attach the invoice. The cost also posts to Money."
          />
          {fieldErrors.form && (
            <p className="form-error" role="alert">
              {fieldErrors.form}
            </p>
          )}
          <Button type="submit">
            <Receipt />
            Save purchase
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FaultDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { reportFault } = useDriverState();
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [estimate, setEstimate] = useState("0");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Report a fault</DialogTitle>
        <DialogDescription>{vehicle.plate} · garage record</DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const estimateValue = Number(estimate);
            const nextErrors: FieldErrors = {};
            if (!title.trim())
              nextErrors.title = "Name the fault so the garage knows what to inspect.";
            if (!estimate.trim() || !Number.isFinite(estimateValue) || estimateValue < 0)
              nextErrors.estimate = "Enter the estimated cost in USD, 0 or more.";
            setFieldErrors(nextErrors);
            if (Object.keys(nextErrors).length) return;
            reportFault({
              vehicleId: vehicle.id,
              title: title.trim(),
              severity,
              estimate: estimateValue,
              note,
              ...(photo ? { photo } : {}),
            });
            onClose();
          }}
        >
          <Field label="Fault" hint={fieldErrors.title ?? ""}>
            <Input
              value={title}
              maxLength={90}
              placeholder="e.g. Rear brake pads worn"
              aria-invalid={Boolean(fieldErrors.title)}
              onChange={(event) => {
                setTitle(event.target.value);
                setFieldErrors((current) => ({ ...current, title: "" }));
              }}
            />
          </Field>
          <div className="ops-form-row">
            <Field label="Severity">
              <Choice
                label="Fault severity"
                value={severity}
                onChange={(value) => setSeverity(value as "low" | "medium" | "high")}
                options={[
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High · stop vehicle" },
                ]}
              />
            </Field>
            <Field label="Estimate · USD" hint={fieldErrors.estimate ?? ""}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={estimate}
                aria-invalid={Boolean(fieldErrors.estimate)}
                onChange={(event) => {
                  setEstimate(event.target.value);
                  setFieldErrors((current) => ({ ...current, estimate: "" }));
                }}
              />
            </Field>
          </div>
          <Field label="Note">
            <Input
              value={note}
              maxLength={140}
              placeholder="What the driver or mechanic reported"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Photo of the fault"
            hint="Snap the damage or the warning light. Stored with the fault in this session."
            value={photo || undefined}
            onChange={setPhoto}
          />
          {fieldErrors.form && (
            <p className="form-error" role="alert">
              {fieldErrors.form}
            </p>
          )}
          <Button type="submit" variant="destructive">
            <CircleAlert />
            Log fault
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TicketDialog({
  vehicle,
  onClose,
}: {
  vehicle: Vehicle;
  onClose: (saved: boolean) => void;
}) {
  const { reportTicket } = useDriverState();
  const [authority, setAuthority] = useState<ArrestRecord["authority"]>("ZRP");
  const [offence, setOffence] = useState("");
  const [fine, setFine] = useState("20");
  const [reference, setReference] = useState("ZRP-77420");
  const [photo, setPhoto] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Record police or council ticket</DialogTitle>
        <DialogDescription>
          {vehicle.plate} · {vehicle.id} · the ticket photo stays with this vehicle.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const amount = Number(fine);
            const nextErrors: FieldErrors = {};
            if (!offence.trim()) nextErrors.offence = "Enter the offence shown on the ticket.";
            if (!reference.trim()) nextErrors.reference = "Enter the ticket number.";
            if (!fine.trim() || !Number.isFinite(amount) || amount <= 0)
              nextErrors.fine = "Enter the fine amount in USD, above zero.";
            setFieldErrors(nextErrors);
            if (Object.keys(nextErrors).length) return;
            reportTicket({
              vehicleId: vehicle.id,
              authority,
              offence: offence.trim(),
              fine: amount,
              reference: reference.trim(),
              ...(photo ? { photo } : {}),
            });
            onClose(true);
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
            <Field label="Ticket number" hint={fieldErrors.reference ?? ""}>
              <Input
                value={reference}
                maxLength={24}
                aria-invalid={Boolean(fieldErrors.reference)}
                onChange={(event) => {
                  setReference(event.target.value);
                  setFieldErrors((current) => ({ ...current, reference: "" }));
                }}
              />
            </Field>
          </div>
          <Field label="Offence" hint={fieldErrors.offence ?? ""}>
            <Input
              value={offence}
              maxLength={90}
              placeholder="e.g. Picking up passengers at an undesignated point"
              aria-invalid={Boolean(fieldErrors.offence)}
              onChange={(event) => {
                setOffence(event.target.value);
                setFieldErrors((current) => ({ ...current, offence: "" }));
              }}
            />
          </Field>
          <Field label="Fine · USD" hint={fieldErrors.fine ?? ""}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={fine}
              aria-invalid={Boolean(fieldErrors.fine)}
              onChange={(event) => {
                setFine(event.target.value);
                setFieldErrors((current) => ({ ...current, fine: "" }));
              }}
            />
          </Field>
          <EvidencePicker
            label="Photo of the ticket"
            hint="Take a photo of the ticket. It is attached to the record and the fine is added to Money → Expenses."
            value={photo || undefined}
            onChange={setPhoto}
          />
          {fieldErrors.form && (
            <p className="form-error" role="alert">
              {fieldErrors.form}
            </p>
          )}
          <Button type="submit" variant="destructive">
            <Receipt />
            Record ticket
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ApprovalQueue() {
  const { arrests, vehicles, drivers, activeRole, decideTicket } = useDriverState();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const pending = arrests.filter((record) => record.approval === "pending");
  const canDecide = can(activeRole, "tickets.decide");

  if (!pending.length && !notice && !error) return null;

  function decide(id: string, decision: "approved" | "declined") {
    const result = decideTicket(id, decision);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setNotice(
      decision === "approved"
        ? `Ticket approved. The fine is now in Money → Expenses and the warning is on the driver's record.`
        : "Ticket declined. No fine or warning was applied.",
    );
  }

  return (
    <div className="approval-queue">
      <Panel
        title="Waiting for approval"
        subtitle="Driver-posted tickets need the owner or a manager before fines and warnings apply"
        action={pending.length ? <Tag tone="warn">{pending.length} waiting</Tag> : undefined}
      >
        {notice && (
          <Notice>
            <Check />
            {notice}
          </Notice>
        )}
        {error && (
          <Notice tone="warn">
            <CircleAlert />
            {error}
          </Notice>
        )}
        <div className="record-list">
          {pending.map((record) => {
            const vehicle = vehicles.find((item) => item.id === record.vehicleId);
            const driver = drivers.find((item) => item.id === record.driverId);
            return (
              <div className="record-row" key={record.id}>
                <span>
                  <strong>Decide ticket · {record.offence}</strong>{" "}
                  <small>
                    Owner: {driver?.name ?? "unassigned driver"} ·{" "}
                    {vehicle?.plate ?? record.vehicleId} · {record.authority} · {record.reference} ·{" "}
                    {formatDate(record.date)}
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
                  {canDecide ? (
                    <span className="row-actions">
                      <Button size="sm" onClick={() => decide(record.id, "approved")}>
                        <Check />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => decide(record.id, "declined")}
                      >
                        <X />
                        Decline
                      </Button>
                    </span>
                  ) : (
                    <Tag tone="warn">Needs owner or manager</Tag>
                  )}
                </span>
              </div>
            );
          })}
          {!pending.length && (
            <p className="muted-copy">
              Nothing waiting. New driver-posted tickets appear here for the owner or a manager.
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}

function NewVehicleDialog({ onClose }: { onClose: (message?: string) => void }) {
  const { addVehicle } = useDriverState();
  const [plate, setPlate] = useState("");
  const [year, setYear] = useState(String(new Date(`${SAMPLE_TODAY}T00:00:00`).getFullYear() - 2));
  const [colour, setColour] = useState("");
  const [seats, setSeats] = useState("4");
  const [odometer, setOdometer] = useState("");
  const [acquiredOn, setAcquiredOn] = useState(SAMPLE_TODAY);
  const [status, setStatus] = useState<Vehicle["status"]>("idle");
  const [trackerExpiresOn, setTrackerExpiresOn] = useState(nextYear(SAMPLE_TODAY));
  const [monthlyUsd, setMonthlyUsd] = useState("12");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Add a vehicle</DialogTitle>
        <DialogDescription>Opens a vehicle file with four compliance documents.</DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = addVehicle({
              plate,
              year: Number(year),
              colour,
              seats: Number(seats),
              odometer: Number(odometer),
              acquiredOn,
              status,
              trackerExpiresOn,
              monthlyUsd: Number(monthlyUsd),
            });
            if (!result.ok) {
              const field = errorFieldFor(result.error);
              setFieldErrors({ [field]: result.error });
              return;
            }
            onClose(
              `${plate.trim().toUpperCase()} added with a new vehicle file and four documents.`,
            );
          }}
        >
          <div className="ops-form-row">
            <Field label="Number plate" hint={fieldErrors.plate ?? ""}>
              <Input
                value={plate}
                maxLength={12}
                placeholder="e.g. AGB 1122"
                aria-invalid={Boolean(fieldErrors.plate)}
                onChange={(event) => {
                  setPlate(event.target.value);
                  setFieldErrors((current) => ({ ...current, plate: "" }));
                }}
              />
            </Field>
            <Field label="Year">
              <Input
                type="number"
                min={1990}
                max={new Date(`${SAMPLE_TODAY}T00:00:00`).getFullYear() + 1}
                value={year}
                aria-invalid={Boolean(fieldErrors.year)}
                onChange={(event) => {
                  setYear(event.target.value);
                  setFieldErrors((current) => ({ ...current, year: "" }));
                }}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Colour">
              <Input
                value={colour}
                maxLength={30}
                placeholder="e.g. Pearl white"
                onChange={(event) => setColour(event.target.value)}
              />
            </Field>
            <Field label="Seats" hint={fieldErrors.seats ?? ""}>
              <Input
                type="number"
                min={1}
                max={16}
                value={seats}
                aria-invalid={Boolean(fieldErrors.seats)}
                onChange={(event) => {
                  setSeats(event.target.value);
                  setFieldErrors((current) => ({ ...current, seats: "" }));
                }}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Odometer · km" hint={fieldErrors.odometer ?? ""}>
              <Input
                type="number"
                min={0}
                value={odometer}
                placeholder="0"
                aria-invalid={Boolean(fieldErrors.odometer)}
                onChange={(event) => {
                  setOdometer(event.target.value);
                  setFieldErrors((current) => ({ ...current, odometer: "" }));
                }}
              />
            </Field>
            <Field label="Acquired on">
              <Input
                type="date"
                max={SAMPLE_TODAY}
                value={acquiredOn}
                onChange={(event) => setAcquiredOn(event.target.value)}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Status">
              <Choice
                label="Vehicle status"
                value={status}
                onChange={(value) => setStatus(value as Vehicle["status"])}
                options={[
                  { value: "idle", label: "Parked" },
                  { value: "active", label: "On road" },
                  { value: "workshop", label: "In workshop" },
                ]}
              />
            </Field>
            <Field label="Tracker expires" hint={fieldErrors.trackerExpiresOn ?? ""}>
              <Input
                type="date"
                min={SAMPLE_TODAY}
                value={trackerExpiresOn}
                aria-invalid={Boolean(fieldErrors.trackerExpiresOn)}
                onChange={(event) => {
                  setTrackerExpiresOn(event.target.value);
                  setFieldErrors((current) => ({ ...current, trackerExpiresOn: "" }));
                }}
              />
            </Field>
          </div>
          <Field label="Tracker fee · USD per month" hint={fieldErrors.cost ?? ""}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={monthlyUsd}
              aria-invalid={Boolean(fieldErrors.cost)}
              onChange={(event) => {
                setMonthlyUsd(event.target.value);
                setFieldErrors((current) => ({ ...current, cost: "" }));
              }}
            />
          </Field>
          {fieldErrors.form && (
            <p className="form-error" role="alert">
              {fieldErrors.form}
            </p>
          )}
          <Button type="submit" disabled={!plate.trim() || !odometer}>
            <Plus />
            Add vehicle
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VehicleEditDialog({
  vehicle,
  onClose,
}: {
  vehicle: Vehicle;
  onClose: (message?: string) => void;
}) {
  const { drivers, updateVehicle, removeVehicle } = useDriverState();
  const [plate, setPlate] = useState(vehicle.plate);
  const [year, setYear] = useState(String(vehicle.year));
  const [colour, setColour] = useState(vehicle.colour);
  const [seats, setSeats] = useState(String(vehicle.seats));
  const [odometer, setOdometer] = useState(String(vehicle.odometer));
  const [acquiredOn, setAcquiredOn] = useState(vehicle.acquiredOn);
  const [status, setStatus] = useState<Vehicle["status"]>(vehicle.status);
  const [driverId, setDriverId] = useState(vehicle.driverId ?? "");
  const [trackerExpiresOn, setTrackerExpiresOn] = useState(vehicle.tracker.expiresOn);
  const [monthlyUsd, setMonthlyUsd] = useState(String(vehicle.tracker.monthlyUsd));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Dialog open onOpenChange={(value) => !value && onClose()}>
        <DialogContent>
          <DialogTitle>Edit {vehicle.plate}</DialogTitle>
          <DialogDescription>
            {vehicle.id} · {vehicle.odometer.toLocaleString()} km
          </DialogDescription>
          <form
            className="ops-form"
            onSubmit={(event) => {
              event.preventDefault();
              const result = updateVehicle(vehicle.id, {
                plate,
                year: Number(year),
                colour,
                seats: Number(seats),
                odometer: Number(odometer),
                acquiredOn,
                status,
                trackerExpiresOn,
                monthlyUsd: Number(monthlyUsd),
                driverId: driverId || null,
              });
              if (!result.ok) {
                const field = errorFieldFor(result.error);
                setFieldErrors({ [field]: result.error });
                return;
              }
              onClose("Vehicle file updated.");
            }}
          >
            <div className="ops-form-row">
              <Field label="Number plate" hint={fieldErrors.plate ?? ""}>
                <Input
                  value={plate}
                  maxLength={12}
                  aria-invalid={Boolean(fieldErrors.plate)}
                  onChange={(event) => {
                    setPlate(event.target.value);
                    setFieldErrors((current) => ({ ...current, plate: "" }));
                  }}
                />
              </Field>
              <Field label="Year">
                <Input
                  type="number"
                  min={1990}
                  max={new Date(`${SAMPLE_TODAY}T00:00:00`).getFullYear() + 1}
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                />
              </Field>
            </div>
            <div className="ops-form-row">
              <Field label="Colour">
                <Input
                  value={colour}
                  maxLength={30}
                  onChange={(event) => setColour(event.target.value)}
                />
              </Field>
              <Field label="Seats" hint={fieldErrors.seats ?? ""}>
                <Input
                  type="number"
                  min={1}
                  max={16}
                  value={seats}
                  aria-invalid={Boolean(fieldErrors.seats)}
                  onChange={(event) => {
                    setSeats(event.target.value);
                    setFieldErrors((current) => ({ ...current, seats: "" }));
                  }}
                />
              </Field>
            </div>
            <div className="ops-form-row">
              <Field
                label="Odometer · km"
                hint={
                  fieldErrors.odometer ??
                  `Cannot be below ${vehicle.service.lastOdometer.toLocaleString()} km, the last service reading.`
                }
              >
                <Input
                  type="number"
                  min={vehicle.service.lastOdometer}
                  value={odometer}
                  aria-invalid={Boolean(fieldErrors.odometer)}
                  onChange={(event) => {
                    setOdometer(event.target.value);
                    setFieldErrors((current) => ({ ...current, odometer: "" }));
                  }}
                />
              </Field>
              <Field label="Acquired on">
                <Input
                  type="date"
                  max={SAMPLE_TODAY}
                  value={acquiredOn}
                  onChange={(event) => setAcquiredOn(event.target.value)}
                />
              </Field>
            </div>
            <div className="ops-form-row">
              <Field label="Status">
                <Choice
                  label="Vehicle status"
                  value={status}
                  onChange={(value) => setStatus(value as Vehicle["status"])}
                  options={[
                    { value: "active", label: "On road" },
                    { value: "workshop", label: "In workshop" },
                    { value: "idle", label: "Parked" },
                  ]}
                />
              </Field>
              <Field label="Assigned driver" hint={fieldErrors.driverId ?? ""}>
                <Choice
                  label="Assigned driver"
                  value={driverId}
                  onChange={(value) => {
                    setDriverId(value);
                    setFieldErrors((current) => ({ ...current, driverId: "" }));
                  }}
                  options={[
                    { value: "", label: "No driver assigned" },
                    ...drivers.map((driver) => ({
                      value: driver.id,
                      label: `${driver.name} · ${driver.id}`,
                    })),
                  ]}
                />
              </Field>
            </div>
            <div className="ops-form-row">
              <Field label="Tracker expires" hint={fieldErrors.trackerExpiresOn ?? ""}>
                <Input
                  type="date"
                  min={SAMPLE_TODAY}
                  value={trackerExpiresOn}
                  aria-invalid={Boolean(fieldErrors.trackerExpiresOn)}
                  onChange={(event) => {
                    setTrackerExpiresOn(event.target.value);
                    setFieldErrors((current) => ({ ...current, trackerExpiresOn: "" }));
                  }}
                />
              </Field>
              <Field label="Tracker fee · USD" hint={fieldErrors.cost ?? ""}>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={monthlyUsd}
                  aria-invalid={Boolean(fieldErrors.cost)}
                  onChange={(event) => {
                    setMonthlyUsd(event.target.value);
                    setFieldErrors((current) => ({ ...current, cost: "" }));
                  }}
                />
              </Field>
            </div>
            {fieldErrors.form && (
              <p className="form-error" role="alert">
                {fieldErrors.form}
              </p>
            )}
            <div className="dialog-actions">
              <Button type="button" variant="outline" onClick={() => onClose()}>
                Cancel
              </Button>
              <Button type="submit">
                <Check />
                Save vehicle
              </Button>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="danger-link"
              onClick={() => setConfirming(true)}
            >
              <X />
              Remove vehicle from fleet
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      {confirming && (
        <ConfirmDialog
          title={`Remove ${vehicle.plate}?`}
          description="Only vehicles with no driver and no history can be removed. This also removes its documents."
          confirmLabel="Remove vehicle"
          onClose={() => setConfirming(false)}
          onConfirm={() => {
            const result = removeVehicle(vehicle.id);
            if (!result.ok) {
              setConfirming(false);
              setFieldErrors({ form: result.error });
              return;
            }
            setConfirming(false);
            onClose(`${vehicle.plate} removed from the fleet.`);
          }}
        />
      )}
    </>
  );
}

function FuelDialog({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const { logFuel } = useDriverState();
  const [date, setDate] = useState(SAMPLE_TODAY);
  const [odometer, setOdometer] = useState(String(vehicle.odometer));
  const [litres, setLitres] = useState("");
  const [cost, setCost] = useState("");
  const [station, setStation] = useState("");
  const [receipt, setReceipt] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>Log fuel</DialogTitle>
        <DialogDescription>
          {vehicle.plate} · {vehicle.odometer.toLocaleString()} km
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = logFuel({
              vehicleId: vehicle.id,
              date,
              odometer: Number(odometer),
              litres: Number(litres),
              cost: Number(cost),
              station,
              ...(receipt ? { receipt, receiptName } : {}),
            });
            if (!result.ok) {
              const field = errorFieldFor(result.error);
              setFieldErrors({ [field]: result.error });
              return;
            }
            onClose();
          }}
        >
          <div className="ops-form-row">
            <Field label="Date">
              <Input
                type="date"
                max={SAMPLE_TODAY}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
            <Field
              label="Odometer · km"
              hint={
                fieldErrors.odometer ??
                `At least ${vehicle.odometer.toLocaleString()} km, the current reading.`
              }
            >
              <Input
                type="number"
                min={vehicle.odometer}
                value={odometer}
                aria-invalid={Boolean(fieldErrors.odometer)}
                onChange={(event) => {
                  setOdometer(event.target.value);
                  setFieldErrors((current) => ({ ...current, odometer: "" }));
                }}
              />
            </Field>
          </div>
          <div className="ops-form-row">
            <Field label="Litres" hint={fieldErrors.litres ?? ""}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={litres}
                aria-invalid={Boolean(fieldErrors.litres)}
                onChange={(event) => {
                  setLitres(event.target.value);
                  setFieldErrors((current) => ({ ...current, litres: "" }));
                }}
              />
            </Field>
            <Field label="Cost · USD" hint={fieldErrors.cost ?? ""}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={cost}
                aria-invalid={Boolean(fieldErrors.cost)}
                onChange={(event) => {
                  setCost(event.target.value);
                  setFieldErrors((current) => ({ ...current, cost: "" }));
                }}
              />
            </Field>
          </div>
          <Field label="Filling station" hint={fieldErrors.station ?? ""}>
            <Input
              value={station}
              maxLength={60}
              placeholder="e.g. Shell Borrowdale"
              aria-invalid={Boolean(fieldErrors.station)}
              onChange={(event) => {
                setStation(event.target.value);
                setFieldErrors((current) => ({ ...current, station: "" }));
              }}
            />
          </Field>
          <EvidencePicker
            label="Fuel receipt"
            allowFiles
            value={receipt || undefined}
            name={receiptName || undefined}
            onChange={(value, fileName) => {
              setReceipt(value);
              setReceiptName(fileName);
            }}
            hint="Photograph the slip or upload the PDF."
          />
          {fieldErrors.form && (
            <p className="form-error" role="alert">
              {fieldErrors.form}
            </p>
          )}
          <Button type="submit">
            <Fuel />
            Save fuel record
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FleetPage() {
  const { vehicles, drivers, documents, faults } = useDriverState();
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");

  return (
    <>
      <OpsHeading
        label="Fleet assets"
        title="Fleet"
        description="Status, next expiry, and open faults for every vehicle — start with the file that needs work."
        action={
          <div className="heading-actions">
            <Button onClick={() => setAdding(true)}>
              <Plus />
              Add vehicle
            </Button>
            <Button variant="outline" asChild>
              <Link to="/compliance">
                <ShieldCheck />
                Compliance radar
              </Link>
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

      <div className="metric-grid">
        <Metric
          label="Vehicles"
          value={String(vehicles.length)}
          caption={`${vehicles.filter((v) => v.status === "active").length} on road · ${vehicles.filter((v) => v.status === "workshop").length} in workshop`}
          icon={<CarFront />}
        />
        <Metric
          label="Open faults"
          value={String(openFaults(faults).length)}
          caption="Across the whole fleet"
          tone={openFaults(faults).length ? "danger" : "success"}
          icon={<Wrench />}
        />
        <Metric
          label="Compliance"
          value={`${documents.filter((doc) => daysUntil(doc.expiresOn) >= 0).length}/${documents.length}`}
          caption="Documents currently valid"
          tone={documents.some((doc) => daysUntil(doc.expiresOn) < 0) ? "warn" : "success"}
          icon={<FileCheck2 />}
        />
        <Metric
          label="Trackers"
          value={`${vehicles.filter((v) => v.tracker.active).length}/${vehicles.length}`}
          caption="Reporting live positions"
          tone={vehicles.every((v) => v.tracker.active) ? "success" : "warn"}
          icon={<Satellite />}
        />
      </div>

      <ApprovalQueue />

      <div className="vehicle-grid">
        {vehicles.map((vehicle) => {
          const service = serviceState(vehicle);
          const vehicleFaults = openFaults(faults, vehicle.id);
          const vehicleDocs = documentsFor(vehicle.id, documents);
          const worst = [...vehicleDocs].sort(
            (a, b) => daysUntil(a.expiresOn) - daysUntil(b.expiresOn),
          )[0];
          const driver = drivers.find((item) => item.id === vehicle.driverId);
          return (
            <Link
              key={vehicle.id}
              to="/fleet/$vehicleId"
              params={{ vehicleId: vehicle.id }}
              className="vehicle-card"
            >
              <div className="vehicle-top">
                <span className="vehicle-mark">
                  <CarFront />
                </span>
                <div>
                  <strong>{vehicle.plate}</strong>{" "}
                  <small>
                    {vehicle.year} · {vehicle.id}
                  </small>
                </div>
                <Tag tone={vehicleTone(vehicle)}>{vehicleStatusLabel(vehicle)}</Tag>
              </div>
              <div className="vehicle-driver">
                <span className="avatar">
                  {driver?.name
                    .split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("") ?? "—"}
                </span>
                <span>
                  <strong>{driver?.name ?? "No driver assigned"}</strong>{" "}
                  <small>{driver ? `${driver.id} · sub-account` : "Assign from Dispatch"}</small>
                </span>
              </div>
              <div className="vehicle-stats">
                <span>
                  <Gauge />
                  {vehicle.odometer.toLocaleString()} km
                </span>{" "}
                <span>
                  <Wrench />
                  {service.kmRemaining <= 0
                    ? "Service overdue"
                    : `${Math.max(service.kmRemaining, 0).toLocaleString()} km to service`}
                </span>{" "}
                <span>
                  <Satellite />
                  {vehicle.tracker.active ? "Tracker live" : "Tracker offline"}
                </span>
              </div>
              <div className="vehicle-footer">
                {worst ? (
                  <Tag tone={expiryTagTone(expiryTone(worst.expiresOn))}>
                    {expiryLabel(worst.expiresOn)}
                  </Tag>
                ) : (
                  <Tag tone="success">Compliance current</Tag>
                )}
                {vehicleFaults.length > 0 && (
                  <Tag
                    tone={
                      vehicleFaults.some((fault) => fault.severity === "high") ? "danger" : "warn"
                    }
                  >
                    {vehicleFaults.length} open fault{vehicleFaults.length === 1 ? "" : "s"}
                  </Tag>
                )}
                <ChevronRight />
              </div>
            </Link>
          );
        })}
      </div>

      {adding && (
        <NewVehicleDialog
          onClose={(message) => {
            setAdding(false);
            if (message) setNotice(message);
          }}
        />
      )}
    </>
  );
}

export function VehicleDetailPage({ vehicleId }: { vehicleId: string }) {
  const {
    vehicles,
    drivers,
    documents,
    faults,
    garageVisits,
    assets,
    fuelLogs,
    arrests,
    hires,
    expenses,
    checks,
    assignments,
    locations,
    tripProgress,
    shifts,
    rechargeTracker,
    setTrackerAutoRecharge,
    setFaultStatus,
    activeRole,
  } = useDriverState();
  const [renewing, setRenewing] = useState<ComplianceDocument | null>(null);
  const [servicing, setServicing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [ticketing, setTicketing] = useState(false);
  const [buyingAsset, setBuyingAsset] = useState(false);
  const [editing, setEditing] = useState(false);
  const [fueling, setFueling] = useState(false);
  const [notice, setNotice] = useState("");
  const vehicle = vehicles.find((item) => item.id === vehicleId);

  if (!vehicle) {
    return (
      <div className="empty-state">
        <CarFront />
        <h3>Vehicle not found</h3>
        <p>This vehicle is not in your fleet file.</p>
        <Button variant="outline" asChild>
          <Link to="/fleet">Back to fleet</Link>
        </Button>
      </div>
    );
  }

  const driver = drivers.find((item) => item.id === vehicle.driverId);
  const service = serviceState(vehicle);
  const vehicleDocs = documentsFor(vehicle.id, documents);
  const nextExpiry = [...vehicleDocs].sort(
    (a, b) => daysUntil(a.expiresOn) - daysUntil(b.expiresOn),
  )[0];
  const dueDocs = vehicleDocs.filter((doc) => expiryTone(doc.expiresOn) !== "ok");
  const vehicleFaults = faults.filter((fault) => fault.vehicleId === vehicle.id);
  const vehicleVisits = garageVisits.filter((visit) => visit.vehicleId === vehicle.id);
  const vehicleAssets = assets.filter((asset) => asset.vehicleId === vehicle.id);
  const vehicleArrests = arrests.filter((record) => record.vehicleId === vehicle.id);
  const vehicleHires = hires.filter((hire) => hire.vehicleId === vehicle.id);
  const vehicleExpenses = expenses.filter((expense) => expense.vehicleId === vehicle.id);
  const vehicleFuel = fuelLogs.filter((log) => log.vehicleId === vehicle.id);
  const vehicleChecks = checks.filter((check) => check.vehicleId === vehicle.id);
  const open = vehicleFaults.filter((fault) => fault.status !== "fixed");
  const highFaults = open.filter((fault) => fault.severity === "high");
  const garageSpend = vehicleVisits.reduce((total, visit) => total + visit.cost, 0);
  const expenseSpend = vehicleExpenses.reduce((total, expense) => total + expense.amount, 0);
  const shift = shifts.find((item) => item.driverId === vehicle.driverId);
  const activeAssignment = assignments.find(
    (assignment) => assignment.vehicleId === vehicle.id && assignment.status === "active",
  );
  const scheduledAssignment = assignments.find(
    (assignment) => assignment.vehicleId === vehicle.id && assignment.status === "assigned",
  );
  const nextHire = vehicleHires.find((hire) => hire.status === "upcoming");
  const todayCheck = vehicle.driverId ? todayCheckFor(vehicle.driverId, checks) : undefined;
  // Recharging adds 30 days and never pulls an active expiry backwards.
  const renewDate = addDays(
    vehicle.tracker.expiresOn > SAMPLE_TODAY ? vehicle.tracker.expiresOn : SAMPLE_TODAY,
    30,
  );
  const tripEta = (() => {
    if (!activeAssignment) return null;
    const from = pointForPlace(locations.find((item) => item.vehicleId === vehicle.id)?.area);
    const to = pointForPlace(activeAssignment.destination);
    if (!from || !to) return null;
    return estimateTrip(from, to, tripProgress[activeAssignment.id] ?? 0.24);
  })();

  return (
    <>
      <OpsHeading
        label="Vehicle file"
        title={vehicle.plate}
        description={`${vehicle.year} ${vehicle.colour} vehicle · ${driver ? `assigned to ${driver.name}` : "no driver assigned"} · ${nextExpiry ? `next document ${expiryLabel(nextExpiry.expiresOn).toLowerCase()}` : "no documents on file"}`}
        action={
          <div className="heading-actions">
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil />
              Edit vehicle
            </Button>
            <Button variant="outline" asChild>
              <Link to="/fleet">
                <ArrowLeft />
                All vehicles
              </Link>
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

      {(dueDocs.length > 0 || highFaults.length > 0 || service.kmRemaining <= 0) && (
        <Notice tone="warn">
          <CircleAlert />
          Needs attention:{" "}
          {[
            dueDocs.length
              ? `${dueDocs.length} document${dueDocs.length === 1 ? "" : "s"} to renew`
              : null,
            highFaults.length
              ? `${highFaults.length} high-severity fault${highFaults.length === 1 ? "" : "s"}`
              : null,
            service.kmRemaining <= 0 ? "service overdue" : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Notice>
      )}

      <div className="vehicle-hero">
        <div className="vehicle-hero-main">
          <span className="vehicle-hero-icon">
            <CarFront />
          </span>
          <div>
            <div className="vehicle-hero-title">
              <h2>{vehicle.plate}</h2>
              <Tag tone={vehicleTone(vehicle)}>{vehicleStatusLabel(vehicle)}</Tag>
            </div>
            <p>
              {vehicle.odometer.toLocaleString()} km · {vehicle.seats} seats · acquired{" "}
              {formatDate(vehicle.acquiredOn)}
            </p>
            <div className="vehicle-hero-actions">
              <Button size="sm" onClick={() => setServicing(true)}>
                <Wrench />
                Log service
              </Button>
              <Button size="sm" variant="outline" onClick={() => setReporting(true)}>
                <CircleAlert />
                Report fault
              </Button>
              <Button size="sm" variant="outline" onClick={() => setTicketing(true)}>
                <Receipt />
                Record ticket
              </Button>
              <Button size="sm" variant="outline" onClick={() => setFueling(true)}>
                <Fuel />
                Log fuel
              </Button>
            </div>
          </div>
        </div>
        <div className="vehicle-hero-stats">
          <div>
            <span>Next document</span>
            <strong>{nextExpiry ? expiryLabel(nextExpiry.expiresOn) : "None on file"}</strong>{" "}
            <small>
              {nextExpiry
                ? `${nextExpiry.kind} · ${formatDate(nextExpiry.expiresOn)}`
                : "Open compliance to add records"}
            </small>
          </div>
          <div>
            <span>Open faults</span>
            <strong>{open.length}</strong>{" "}
            <small>
              {highFaults.length
                ? `${highFaults.length} high severity`
                : garageSpend
                  ? `${money(garageSpend)} garage spend`
                  : "No garage spend"}
            </small>
          </div>
          <div>
            <span>Next service</span>
            <strong>
              {service.kmRemaining <= 0 ? "Overdue" : `${service.kmRemaining.toLocaleString()} km`}
            </strong>{" "}
            <small>Last {formatDate(vehicle.service.lastOn)}</small>
          </div>
        </div>
      </div>

      <div className="ops-grid two wide-left">
        <div className="stack">
          <Panel
            title="Compliance"
            subtitle={
              dueDocs.length
                ? `${dueDocs.length} document${dueDocs.length === 1 ? "" : "s"} need a renewal decision`
                : "Fitness, licence, route permit, and insurance are current"
            }
            action={
              <Tag tone={dueDocs.length ? "warn" : "success"}>
                {dueDocs.length ? `${dueDocs.length} due` : "All current"}
              </Tag>
            }
          >
            <div className="compliance-rows">
              {[...vehicleDocs]
                .sort((a, b) => daysUntil(a.expiresOn) - daysUntil(b.expiresOn))
                .map((doc) => {
                  const due = expiryTone(doc.expiresOn) !== "ok";
                  return (
                    <div className="compliance-row" key={doc.id}>
                      <span className="compliance-icon">
                        <FileCheck2 />
                      </span>
                      <span>
                        <strong>
                          {due ? "Renew" : "Review"} {doc.kind}
                        </strong>{" "}
                        <small>
                          {doc.reference} · {doc.issuer}
                        </small>
                        {doc.photo && (
                          <a
                            className="evidence-link"
                            href={doc.photo}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <img
                              className="evidence-thumb"
                              src={doc.photo}
                              alt={`Photo of ${doc.kind}`}
                            />
                            Renewal photo
                          </a>
                        )}
                      </span>
                      <span className="compliance-date">
                        <Tag tone={expiryTagTone(expiryTone(doc.expiresOn))}>
                          {expiryLabel(doc.expiresOn)}
                        </Tag>
                        <small>{formatDate(doc.expiresOn)}</small>
                      </span>
                      <Button size="sm" variant="outline" onClick={() => setRenewing(doc)}>
                        {due ? "Renew" : "Update"}
                      </Button>
                    </div>
                  );
                })}
            </div>
          </Panel>

          <Panel
            title="Faults, garage & service"
            subtitle="Open faults first, then service and garage history"
            action={
              <Button size="sm" variant="outline" onClick={() => setReporting(true)}>
                <CircleAlert />
                Report fault
              </Button>
            }
          >
            <div className="service-banner">
              <span className={`service-state ${service.tone}`}>
                <Wrench />
              </span>
              <div>
                <strong>{service.label}</strong>{" "}
                <small>
                  Last serviced {formatDate(vehicle.service.lastOn)} at{" "}
                  {vehicle.service.lastOdometer.toLocaleString()} km · {vehicle.service.garage}
                </small>
              </div>
              <Button size="sm" variant="outline" onClick={() => setServicing(true)}>
                Log service
              </Button>
            </div>
            <div className="fault-list">
              {vehicleFaults.map((fault) => (
                <div className="fault-row" key={fault.id}>
                  <span className={`severity-dot ${fault.severity}`} />
                  <span>
                    <strong>
                      {fault.status === "fixed" ? "Fixed" : "Decide"} · {fault.title}
                    </strong>{" "}
                    <small>
                      {fault.id} · reported {formatDate(fault.reportedOn)}
                      {fault.garage ? ` · ${fault.garage}` : ""}
                    </small>
                    {fault.photo && <AttachmentLink value={fault.photo} label="Issue photo" />}
                    {fault.status !== "fixed" && (
                      <span className="fault-actions">
                        {fault.status === "open" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              const result = setFaultStatus(fault.id, "in garage");
                              setNotice(
                                result.ok
                                  ? `${vehicle.plate} moved to the garage for “${fault.title}”.`
                                  : result.error,
                              );
                            }}
                          >
                            <Wrench />
                            To garage
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const result = setFaultStatus(fault.id, "fixed");
                            setNotice(
                              result.ok
                                ? `“${fault.title}” marked fixed · ${money(fault.cost ?? fault.estimate)} charged to maintenance.`
                                : result.error,
                            );
                          }}
                        >
                          <Check />
                          Mark fixed
                        </Button>
                      </span>
                    )}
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
                    {fault.status === "fixed"
                      ? "Fixed"
                      : fault.status === "in garage"
                        ? "In garage"
                        : "Open"}
                  </Tag>
                  <strong className="fault-cost">
                    {money(fault.cost ?? fault.estimate)}
                    <small>{fault.cost ? "paid" : "estimate"}</small>
                  </strong>
                </div>
              ))}
            </div>
            <p className="eyebrow garage-label">Garage visits</p>
            <div className="garage-list">
              {vehicleVisits.map((visit) => (
                <div className="garage-row" key={visit.id}>
                  <span className="garage-icon">
                    <Receipt />
                  </span>
                  <span>
                    <strong>{visit.work}</strong>{" "}
                    <small>
                      Garage: {visit.garage} · {formatDate(visit.date)} · {visit.invoice}
                    </small>
                    {visit.photo && (
                      <AttachmentLink value={visit.photo} name={visit.photoName} label="Invoice" />
                    )}
                  </span>
                  <span className="garage-km">{visit.odometer.toLocaleString()} km</span>
                  <strong className="fault-cost">{money(visit.cost)}</strong>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            title="Tyres, battery & purchases"
            subtitle="What was fitted, when, and at what cost"
            action={
              <Button size="sm" variant="outline" onClick={() => setBuyingAsset(true)}>
                <Receipt />
                Record purchase
              </Button>
            }
          >
            <div className="asset-grid">
              {vehicleAssets.map((asset) => (
                <div className="asset-card" key={asset.id}>
                  <span className="asset-icon">
                    {asset.kind === "Battery" ? <Battery /> : <Gauge />}
                  </span>
                  <div>
                    <strong>{asset.description}</strong>{" "}
                    <small>
                      {asset.supplier} · {formatDate(asset.fittedOn)}
                    </small>
                    <span>{asset.detail}</span>
                    {asset.receipt && (
                      <AttachmentLink
                        value={asset.receipt}
                        name={asset.receiptName}
                        label="Receipt"
                      />
                    )}
                  </div>
                  <strong>{money(asset.cost)}</strong>
                </div>
              ))}
              {!vehicleAssets.length && <p className="muted-copy">No purchases recorded yet.</p>}
            </div>
          </Panel>
        </div>

        <div className="stack">
          <Panel
            title="Schedule & ETA"
            subtitle={
              driver
                ? `${driver.name} · ${shift ? `${shift.days}, ${shift.start}–${shift.end}` : "no shift set"}`
                : "No driver assigned"
            }
          >
            <div className="profile-row">
              <span>Shift</span>
              <strong>{shift ? `${shift.start}–${shift.end}` : "Not scheduled"}</strong>
            </div>
            <div className="profile-row">
              <span>Working days</span>
              <strong>{shift?.days ?? "—"}</strong>
            </div>
            <div className="profile-row">
              <span>Today's pre-trip</span>
              {todayCheck ? (
                <Tag tone={todayCheck.result === "cleared" ? "success" : "danger"}>
                  {todayCheck.result === "cleared" ? "Cleared" : "Blocked"} · {todayCheck.time}
                </Tag>
              ) : (
                <Tag tone="warn">Not done</Tag>
              )}
            </div>
            <div className="profile-row">
              <span>Current trip</span>
              <strong>
                {activeAssignment
                  ? `${activeAssignment.kind} → ${activeAssignment.destination}`
                  : scheduledAssignment
                    ? `Scheduled → ${scheduledAssignment.destination}`
                    : "No live trip"}
              </strong>
            </div>
            {tripEta && (
              <div className="profile-row">
                <span>Live ETA</span>
                <strong>
                  {tripEta.etaMinutes} min · {tripEta.kmLeft.toFixed(1)} km left
                </strong>
              </div>
            )}
            <div className="profile-row">
              <span>Next service</span>
              <strong>{service.label}</strong>
            </div>
            <div className="profile-row">
              <span>Tracker recharge</span>
              <strong>{expiryLabel(vehicle.tracker.expiresOn)}</strong>
            </div>
            {nextHire && (
              <div className="profile-row">
                <span>Next hire</span>
                <strong>
                  {nextHire.destination} · {formatDate(nextHire.startOn)}
                </strong>
              </div>
            )}
            <Button variant="outline" size="sm" className="panel-button" asChild>
              <Link to="/track/$vehicleId" params={{ vehicleId: vehicle.id }}>
                <Navigation />
                {activeAssignment
                  ? `Live ETA · ${activeAssignment.destination}`
                  : "Open live tracking"}
              </Link>
            </Button>
          </Panel>

          <Panel title="Tracker" subtitle={`${vehicle.tracker.provider} · ${vehicle.tracker.id}`}>
            <div className="tracker-card">
              <span className={`tracker-state ${vehicle.tracker.active ? "live" : "off"}`}>
                <Satellite />
              </span>
              <div>
                <strong>{vehicle.tracker.active ? "Tracker live" : "Tracker offline"}</strong>{" "}
                <small>Last ping {vehicle.tracker.lastPing}</small>
              </div>
              <Tag tone={vehicle.tracker.active ? "success" : "danger"}>
                {vehicle.tracker.active ? "Active" : "Expired"}
              </Tag>
            </div>
            <div className="profile-row">
              <span>Recharge expiry</span>
              <strong>{formatDate(vehicle.tracker.expiresOn)}</strong>
            </div>
            <div className="profile-row">
              <span>Next recharge</span>
              <strong>{money(vehicle.tracker.monthlyUsd)} / month</strong>
            </div>
            <div className="auto-recharge">
              <span>
                <strong>EcoCash auto-recharge</strong>{" "}
                <small>
                  {vehicle.tracker.autoRecharge
                    ? "On · expired trackers renew via EcoCash on their own."
                    : "Off · you are notified when the tracker goes inactive."}
                </small>
              </span>
              <Switch
                checked={vehicle.tracker.autoRecharge}
                aria-label="Tracker auto-recharge"
                onCheckedChange={(value) => {
                  setNotice(setTrackerAutoRecharge(vehicle.id, value));
                }}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="panel-button"
              onClick={() => {
                rechargeTracker(vehicle.id, renewDate);
                setNotice(
                  `${vehicle.tracker.id} recharged to ${formatDate(renewDate)} · ${money(vehicle.tracker.monthlyUsd)} EcoCash.`,
                );
              }}
            >
              <Satellite />
              Recharge for 30 days
            </Button>
          </Panel>

          <Panel title="Assigned driver">
            {driver ? (
              canOpenRoute(activeRole, "/drivers") ? (
                <Link
                  to="/drivers/$driverId"
                  params={{ driverId: driver.id }}
                  className="assigned-driver"
                >
                  <span className="avatar">
                    {driver.name
                      .split(" ")
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")}
                  </span>
                  <span>
                    <strong>{driver.name}</strong>{" "}
                    <small>
                      {driver.id} · {driver.phone}
                    </small>
                  </span>
                  <ChevronRight />
                </Link>
              ) : (
                <div className="assigned-driver">
                  <span className="avatar">
                    {driver.name
                      .split(" ")
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")}
                  </span>
                  <span>
                    <strong>{driver.name}</strong>{" "}
                    <small>
                      {driver.id} · {driver.phone}
                    </small>
                  </span>
                </div>
              )
            ) : (
              <p className="muted-copy">No driver assigned. Use Dispatch to assign this vehicle.</p>
            )}
            <div className="profile-row">
              <span>Safety checks</span>
              <strong>{vehicleChecks.length} recorded</strong>
            </div>
            <div className="profile-row">
              <span>Vehicle expenses</span>
              <strong>{money(expenseSpend)}</strong>
            </div>
          </Panel>

          <Panel
            title="Council & police records"
            subtitle="Arrests, fines, and payment status"
            action={
              <Button size="sm" variant="outline" onClick={() => setTicketing(true)}>
                <Receipt />
                Record ticket
              </Button>
            }
          >
            <div className="record-list">
              {vehicleArrests.map((record) => (
                <div className="record-row" key={record.id}>
                  <span>
                    <strong>{record.offence}</strong>{" "}
                    <small>
                      {record.authority} · {formatDate(record.date)} · {record.reference}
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
              {!vehicleArrests.length && (
                <p className="muted-copy">No council or police records.</p>
              )}
            </div>
          </Panel>

          <Panel title="Hire history" subtitle="Destination, days, and price">
            <div className="record-list">
              {vehicleHires.map((hire) => (
                <div className="record-row" key={hire.id}>
                  <span>
                    <strong>
                      {hire.destination} · {hire.days} {hire.days === 1 ? "day" : "days"}
                    </strong>{" "}
                    <small>
                      {hire.client} · {formatDate(hire.startOn)}
                    </small>
                  </span>
                  <span className="record-fine">
                    <strong>{money(hire.price)}</strong>
                    <Tag tone={hire.status === "completed" ? "neutral" : "accent"}>
                      {hire.status}
                    </Tag>
                  </span>
                </div>
              ))}
              {!vehicleHires.length && <p className="muted-copy">No hires recorded.</p>}
            </div>
          </Panel>

          <Panel
            title="Fuel log"
            subtitle="Litres, odometer, station, and receipt for every fill"
            action={
              <Button size="sm" variant="outline" onClick={() => setFueling(true)}>
                <Fuel />
                Log fuel
              </Button>
            }
          >
            <div className="record-list">
              {vehicleFuel.map((log) => (
                <div className="record-row" key={log.id}>
                  <span>
                    <strong>
                      {log.station} · {log.litres} L
                    </strong>{" "}
                    <small>
                      {formatDate(log.date)} · {log.odometer.toLocaleString()} km · {log.id}
                    </small>
                    {log.receipt && (
                      <AttachmentLink value={log.receipt} name={log.receiptName} label="Receipt" />
                    )}
                  </span>
                  <span className="record-fine">
                    <strong>{money(log.cost)}</strong>
                  </span>
                </div>
              ))}
              {!vehicleFuel.length && <p className="muted-copy">No fuel records yet.</p>}
            </div>
          </Panel>

          <Panel title="Fuel & running costs" subtitle="Recorded expenses for this vehicle">
            <div className="record-list">
              {vehicleExpenses.slice(0, 5).map((expense) => (
                <div className="record-row" key={expense.id}>
                  <span>
                    <strong>
                      {expense.category} · {expense.note}
                    </strong>{" "}
                    <small>
                      {formatDate(expense.date)} · {expense.paidFrom} · {expense.proof}
                    </small>
                  </span>
                  <span className="record-fine">
                    <strong>{money(expense.amount)}</strong>
                  </span>
                </div>
              ))}
              {!vehicleExpenses.length && <p className="muted-copy">No expenses recorded.</p>}
            </div>
          </Panel>
        </div>
      </div>

      {renewing && (
        <RenewDialog
          document={renewing}
          onClose={(saved) => {
            if (saved) setNotice(`${renewing.kind} renewal recorded.`);
            setRenewing(null);
          }}
        />
      )}
      {servicing && (
        <ServiceDialog
          vehicle={vehicle}
          onClose={() => {
            setServicing(false);
            setNotice("Service logged and added to Money → Expenses.");
          }}
        />
      )}
      {reporting && (
        <FaultDialog
          vehicle={vehicle}
          onClose={() => {
            setReporting(false);
            setNotice("Fault logged against this vehicle.");
          }}
        />
      )}
      {ticketing && (
        <TicketDialog
          vehicle={vehicle}
          onClose={(saved) => {
            setTicketing(false);
            if (saved) {
              setNotice(
                activeRole === "owner" || activeRole === "manager"
                  ? "Ticket recorded and added to Money → Expenses."
                  : "Ticket sent to the owner or a manager. The fine and warning apply once it is approved.",
              );
            }
          }}
        />
      )}
      {buyingAsset && (
        <AssetDialog
          vehicle={vehicle}
          onClose={() => {
            setBuyingAsset(false);
            setNotice("Purchase saved to this vehicle and posted to Money → Expenses.");
          }}
        />
      )}
      {editing && (
        <VehicleEditDialog
          vehicle={vehicle}
          onClose={(message) => {
            setEditing(false);
            if (message) setNotice(message);
          }}
        />
      )}
      {fueling && (
        <FuelDialog
          vehicle={vehicle}
          onClose={() => {
            setFueling(false);
            setNotice("Fuel logged, odometer updated, and posted to Money → Expenses.");
          }}
        />
      )}
    </>
  );
}
