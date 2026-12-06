import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Banknote,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Download,
  KeyRound,
  LifeBuoy,
  MessageCircle,
  Navigation,
  Package,
  Pencil,
  Phone,
  Plus,
  Receipt,
  Scale,
  Send,
  ShieldCheck,
  Truck,
  Wallet,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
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
import type { ChatContact } from "@/lib/chat-sample";
import { awaitingTier2, needsTier2 } from "@/lib/approvals";
import {
  isTicketOpen,
  priorityTone,
  ticketDueLabel,
  ticketStatusLabel,
  ticketTotals,
} from "@/lib/support-sample";
import {
  assignmentForDriver,
  cashForDriver,
  cashTotals,
  companyAccount,
  DEMO_AS_OF_LABEL,
  expensesTotal,
  money,
  openFaults,
  serviceState,
  SAMPLE_TODAY,
  type Fault,
  type Hire,
} from "@/lib/fleet-sample";
import { sampleTrips } from "@/lib/driver-sample";
import {
  buildLedger,
  cashReconciliation,
  filterLedger,
  ledgerCsv,
  ledgerFileName,
  ledgerTotals,
  reconciliationSnapshot,
  type LedgerEntry,
  type LedgerFilter,
} from "@/lib/ledger";
import {
  isOrderOutstanding,
  jobPartsCost,
  jobStatusLabel,
  jobStatusTone,
  jobTotal,
  jobTotals,
  partStatusLabel,
  partStatusTone,
  type JobCard,
  type JobStatus,
  type PartOrder,
  type PartOrderStatus,
} from "@/lib/workshop-sample";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const hireTone: Record<Hire["status"], "success" | "info" | "warn" | "neutral"> = {
  active: "success",
  upcoming: "info",
  completed: "neutral",
  cancelled: "warn",
};

const severityTone: Record<Fault["severity"], "danger" | "warn" | "info"> = {
  high: "danger",
  medium: "warn",
  low: "info",
};

const faultTone: Record<Fault["status"], "danger" | "warn" | "success"> = {
  open: "danger",
  "in garage": "warn",
  fixed: "success",
};

/** Trip fields shared by the book and edit dialogs. Client fields stay local to each flow. */
function HireTripFields({
  destination,
  onDestination,
  days,
  onDays,
  price,
  onPrice,
  startOn,
  onStartOn,
  notes,
  onNotes,
  destinationPlaceholder,
  destinationMaxLength,
  notesPlaceholder,
  noteHint,
}: {
  destination: string;
  onDestination: (value: string) => void;
  days: string;
  onDays: (value: string) => void;
  price: string;
  onPrice: (value: string) => void;
  startOn: string;
  onStartOn: (value: string) => void;
  notes: string;
  onNotes: (value: string) => void;
  destinationPlaceholder?: string;
  destinationMaxLength?: number;
  notesPlaceholder?: string;
  noteHint?: string;
}) {
  return (
    <>
      <Field label="Destination">
        <Input
          value={destination}
          maxLength={destinationMaxLength}
          placeholder={destinationPlaceholder}
          onChange={(event) => onDestination(event.target.value)}
        />
      </Field>
      <div className="form-split">
        <Field label="Days">
          <Input
            type="number"
            min="1"
            value={days}
            onChange={(event) => onDays(event.target.value)}
          />
        </Field>
        <Field label="Price">
          <Input
            type="number"
            min="1"
            value={price}
            placeholder="0.00"
            onChange={(event) => onPrice(event.target.value)}
          />
        </Field>
      </div>
      <Field label="Start date">
        <Input type="date" value={startOn} onChange={(event) => onStartOn(event.target.value)} />
      </Field>
      <Field label="Notes" hint={noteHint}>
        <Input
          value={notes}
          maxLength={120}
          placeholder={notesPlaceholder}
          onChange={(event) => onNotes(event.target.value)}
        />
      </Field>
    </>
  );
}

export function SalesPage() {
  const { hires, assignments, drivers, vehicles, partners, createHire, updateHire, cancelHire } =
    useDriverState();
  const upcoming = [...hires]
    .filter((hire) => hire.status === "upcoming")
    .sort((a, b) => a.startOn.localeCompare(b.startOn));
  const [hireId, setHireId] = useState(upcoming[0]?.id ?? "");
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookClient, setBookClient] = useState("");
  const [bookNewClient, setBookNewClient] = useState("");
  const [bookDestination, setBookDestination] = useState("");
  const [bookDays, setBookDays] = useState("2");
  const [bookPrice, setBookPrice] = useState("");
  const [bookStart, setBookStart] = useState(SAMPLE_TODAY);
  const [bookNotes, setBookNotes] = useState("");
  const [editing, setEditing] = useState<Hire | null>(null);
  const [editClient, setEditClient] = useState("");
  const [editClientId, setEditClientId] = useState("");
  const [editDestination, setEditDestination] = useState("");
  const [editDays, setEditDays] = useState("2");
  const [editPrice, setEditPrice] = useState("");
  const [editStart, setEditStart] = useState(SAMPLE_TODAY);
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState("");

  const selected = upcoming.find((hire) => hire.id === hireId) ?? upcoming[0];
  const live = hires.filter((hire) => hire.status === "active");
  const closed = [...hires]
    .filter((hire) => hire.status === "completed" || hire.status === "cancelled")
    .sort((a, b) => b.startOn.localeCompare(a.startOn));
  const pipeline = upcoming.reduce((total, hire) => total + hire.price, 0);
  const completed = hires
    .filter((hire) => hire.status === "completed")
    .reduce((total, hire) => total + hire.price, 0);
  const clients = partners.filter((partner) => partner.kind === "client");
  const freeDrivers = drivers.filter((driver) => driver.status !== "invited");
  const available = vehicles.filter((vehicle) => vehicle.status !== "workshop");

  function place() {
    if (!selected) {
      setNoticeOk(false);
      setNotice("Pick a booked hire first.");
      return;
    }
    if (!driverId || !vehicleId) {
      setNoticeOk(false);
      setNotice("Choose the driver and vehicle that will run this hire.");
      return;
    }
    const preferredDriver = drivers.find((item) => item.id === driverId);
    const preferredVehicle = vehicles.find((item) => item.id === vehicleId);
    const handoff = `Ready for dispatch · preferred crew ${preferredDriver?.name ?? "TBD"} in ${preferredVehicle?.plate ?? "TBD"}`;
    const notes = [selected.notes?.trim(), handoff].filter(Boolean).join(" · ");
    const result = updateHire(selected.id, {
      client: selected.client,
      ...(selected.clientId ? { clientId: selected.clientId } : {}),
      destination: selected.destination,
      days: selected.days,
      startOn: selected.startOn,
      price: selected.price,
      notes,
    });
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? `${selected.client} · ${selected.destination} is handed to dispatch with the preferred crew noted on the booking.`
        : result.error,
    );
  }

  function book() {
    const client = bookNewClient.trim() || bookClient;
    const clientId = clients.find((item) => item.name === client)?.id;
    const result = createHire({
      client,
      ...(clientId ? { clientId } : {}),
      destination: bookDestination,
      startOn: bookStart,
      days: Number(bookDays),
      price: Number(bookPrice),
      notes: bookNotes,
    });
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? `${client} booked for ${bookDestination.trim()} as ${result.id}. Choose a driver to dispatch it.`
        : result.error,
    );
    if (result.ok) {
      setHireId(result.id);
      setBookOpen(false);
      setBookDestination("");
      setBookPrice("");
      setBookDays("2");
      setBookStart(SAMPLE_TODAY);
      setBookNewClient("");
      setBookNotes("");
    }
  }

  function startEdit(hire: Hire) {
    setEditing(hire);
    setEditClient(hire.client);
    setEditClientId(hire.clientId ?? clients.find((item) => item.name === hire.client)?.id ?? "");
    setEditDestination(hire.destination);
    setEditDays(String(hire.days));
    setEditPrice(String(hire.price));
    setEditStart(hire.startOn);
    setEditNotes(hire.notes ?? "");
    setEditError("");
  }

  function saveEdit() {
    if (!editing) return;
    const result = updateHire(editing.id, {
      client: editClient,
      ...(editClientId ? { clientId: editClientId } : {}),
      destination: editDestination,
      startOn: editStart,
      days: Number(editDays),
      price: Number(editPrice),
      notes: editNotes,
    });
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    setNoticeOk(true);
    setNotice(`${editing.id} · ${editClient.trim()} updated. Dispatch sees the new details.`);
    setEditing(null);
  }

  function rebook(hire: Hire) {
    const clientId = hire.clientId ?? clients.find((item) => item.name === hire.client)?.id;
    const result = createHire({
      client: hire.client,
      ...(clientId ? { clientId } : {}),
      destination: hire.destination,
      startOn: SAMPLE_TODAY,
      days: hire.days,
      price: hire.price,
      notes: hire.notes ?? "",
    });
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? `${hire.client} · ${hire.destination} rebooked as ${result.id}. Update the dates before dispatch.`
        : result.error,
    );
    if (result.ok) setHireId(result.id);
  }

  function cancel(hire: Hire) {
    const result = cancelHire(hire.id);
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? `${hire.id} · ${hire.client} cancelled. Any dispatched driver and vehicle were released.`
        : result.error,
    );
  }

  function pipelineRow(hire: Hire) {
    const assigned = assignments.find(
      (assignment) => assignment.hireId === hire.id && assignment.status !== "completed",
    );
    const driver = drivers.find((item) => item.id === (assigned?.driverId ?? hire.driverId));
    return (
      <div className="record-row" key={hire.id}>
        <span>
          <strong>
            {hire.client} · {hire.destination}
          </strong>{" "}
          <small>
            {hire.days} {hire.days === 1 ? "day" : "days"} · starts {formatDate(hire.startOn)}
          </small>
          <small>{driver ? `${driver.name} · ${driver.vehicle}` : "No driver placed yet"}</small>
        </span>
        <div className="approval-actions">
          <strong className="record-amount">{money(hire.price)}</strong>
          <Tag tone={hireTone[hire.status]}>
            {assigned ? "Dispatched" : hire.status === "active" ? "on the road" : hire.status}
          </Tag>
          {hire.status === "upcoming" && (
            <>
              <Button size="sm" variant="outline" onClick={() => startEdit(hire)}>
                Edit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => cancel(hire)}>
                Cancel
              </Button>
            </>
          )}
          {(hire.status === "completed" || hire.status === "cancelled") && (
            <Button size="sm" variant="outline" onClick={() => rebook(hire)}>
              Rebook
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Sales account"
        title="Hire pipeline"
        description="Booked hires, client accounts, and driver dispatch for every sold job."
        action={
          <div className="panel-actions">
            <Tag tone="accent">{upcoming.length} upcoming</Tag>
            <Button size="sm" onClick={() => setBookOpen(true)}>
              <Plus />
              Book hire
            </Button>
          </div>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <CircleAlert />}
          {notice}
        </Notice>
      )}

      <div className="metric-grid">
        <Metric
          label="Pipeline value"
          value={money(pipeline)}
          caption={`${upcoming.length} booked hires not started`}
          icon={<Wallet />}
        />
        <Metric
          label="On the road now"
          value={String(live.length)}
          caption={`${money(live.reduce((total, hire) => total + hire.price, 0))} running today`}
          tone="success"
          icon={<Truck />}
        />
        <Metric
          label="Completed revenue"
          value={money(completed)}
          caption={`${hires.filter((hire) => hire.status === "completed").length} closed hires`}
          icon={<Banknote />}
        />
        <Metric
          label="Client accounts"
          value={String(clients.length)}
          caption="Client contacts available for bookings"
          icon={<Building2 />}
        />
      </div>

      <Panel
        title="Hand off a booked hire"
        subtitle="Choose the hire, then note the preferred driver and vehicle for dispatch"
      >
        <div className="ops-form">
          <Field label="Booked hire">
            <Choice
              label="Booked hire"
              value={selected?.id ?? ""}
              onChange={setHireId}
              options={
                upcoming.length
                  ? upcoming.map((hire) => ({
                      value: hire.id,
                      label: `${hire.client} · ${hire.destination} · ${money(hire.price)}`,
                    }))
                  : [{ value: "", label: "No upcoming hires", disabled: true }]
              }
            />
          </Field>
          <div className="form-split">
            <Field label="Preferred driver">
              <Choice
                label="Preferred driver"
                value={driverId}
                onChange={setDriverId}
                options={[
                  { value: "", label: "Choose driver" },
                  ...freeDrivers.map((driver) => ({
                    value: driver.id,
                    label: `${driver.name} · ${driver.vehicle}`,
                  })),
                ]}
              />
            </Field>
            <Field label="Preferred vehicle">
              <Choice
                label="Preferred vehicle"
                value={vehicleId}
                onChange={setVehicleId}
                options={[
                  { value: "", label: "Choose vehicle" },
                  ...available.map((vehicle) => ({
                    value: vehicle.id,
                    label: `${vehicle.plate} · ${vehicle.colour}`,
                  })),
                ]}
              />
            </Field>
          </div>
          {selected && (
            <div className="form-summary">
              <span>
                <strong>{selected.client}</strong>{" "}
                <small>
                  {selected.destination} · {selected.days} {selected.days === 1 ? "day" : "days"} ·{" "}
                  starts {formatDate(selected.startOn)}
                </small>
              </span>
              <strong>{money(selected.price)}</strong>
            </div>
          )}
          <Button onClick={place} disabled={!selected}>
            <Navigation />
            Hand off to dispatch
          </Button>
        </div>
      </Panel>

      <div className="duty-grid">
        <Panel
          title="Booked"
          subtitle="Not started · edit or dispatch next"
          action={<Tag tone="info">{upcoming.length} booked</Tag>}
        >
          <div className="record-list">
            {upcoming.length ? (
              upcoming.map((hire) => pipelineRow(hire))
            ) : (
              <p className="muted-copy">Nothing booked ahead.</p>
            )}
          </div>
        </Panel>

        <Panel
          title="On the road"
          subtitle="Running now · dispatch owns the job"
          action={<Tag tone="success">{live.length} live</Tag>}
        >
          <div className="record-list">
            {live.length ? (
              live.map((hire) => pipelineRow(hire))
            ) : (
              <p className="muted-copy">No hire is running right now.</p>
            )}
          </div>
        </Panel>

        <Panel
          title="Closed"
          subtitle="Completed or cancelled · rebook from here"
          action={<Tag tone="neutral">{closed.length} closed</Tag>}
        >
          <div className="record-list">
            {closed.length ? (
              closed.map((hire) => pipelineRow(hire))
            ) : (
              <p className="muted-copy">No closed hires yet.</p>
            )}
          </div>
          <Button variant="outline" asChild>
            <Link to="/sales/clients">
              Client accounts
              <ChevronRight />
            </Link>
          </Button>
        </Panel>
      </div>

      <Dialog open={bookOpen} onOpenChange={setBookOpen}>
        <DialogContent>
          <DialogTitle>Book a hire</DialogTitle>
          <DialogDescription>
            Add the client and trip. The booking appears in the pipeline until a driver is
            dispatched.
          </DialogDescription>
          <div className="ops-form">
            <Field label="Client account">
              <Choice
                label="Client account"
                value={bookClient}
                onChange={setBookClient}
                options={[
                  { value: "", label: "Choose a client" },
                  ...clients.map((client) => ({ value: client.name, label: client.name })),
                ]}
              />
            </Field>
            {!clients.some((client) => client.name === bookClient) && (
              <Field label="Or type the client name">
                <Input
                  value={bookNewClient}
                  placeholder="e.g. Delta Beverages"
                  onChange={(event) => setBookNewClient(event.target.value)}
                />
              </Field>
            )}
            <HireTripFields
              destination={bookDestination}
              onDestination={setBookDestination}
              days={bookDays}
              onDays={setBookDays}
              price={bookPrice}
              onPrice={setBookPrice}
              startOn={bookStart}
              onStartOn={setBookStart}
              notes={bookNotes}
              onNotes={setBookNotes}
              destinationPlaceholder="e.g. Victoria Falls"
              notesPlaceholder="Pick up at the client depot, 06:00"
              noteHint="Pick-up point, contact person, or special requests."
            />
            <Button onClick={book}>
              <Check />
              Save booking
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editing !== null} onOpenChange={(value) => !value && setEditing(null)}>
        <DialogContent>
          <DialogTitle>Edit {editing?.id}</DialogTitle>
          <DialogDescription>
            Upcoming bookings can change client, dates, destination, and price. A dispatched driver
            is updated automatically.
          </DialogDescription>
          <div className="ops-form">
            <Field label="Client account">
              <Choice
                label="Client account"
                value={editClientId}
                onChange={(value) => {
                  setEditClientId(value);
                  const client = clients.find((item) => item.id === value);
                  if (client) setEditClient(client.name);
                }}
                options={[
                  { value: "", label: "Type the client name below" },
                  ...clients.map((client) => ({ value: client.id, label: client.name })),
                ]}
              />
            </Field>
            <Field label="Client name">
              <Input
                value={editClient}
                maxLength={60}
                onChange={(event) => {
                  setEditClient(event.target.value);
                  setEditClientId("");
                }}
              />
            </Field>
            <HireTripFields
              destination={editDestination}
              onDestination={setEditDestination}
              days={editDays}
              onDays={setEditDays}
              price={editPrice}
              onPrice={setEditPrice}
              startOn={editStart}
              onStartOn={setEditStart}
              notes={editNotes}
              onNotes={setEditNotes}
              destinationMaxLength={60}
            />
            {editError && <p className="form-error">{editError}</p>}
            <div className="dialog-actions">
              <Button variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={saveEdit}>
                <Check />
                Save changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DriverShell>
  );
}

export function SalesClientsPage() {
  const { hires, partners, sendChat, removePartner } = useDriverState();
  const clients = partners.filter((partner) => partner.kind === "client");
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);
  const [dialog, setDialog] = useState<
    { mode: "add" } | { mode: "edit"; client: ChatContact } | null
  >(null);
  const [pendingRemoval, setPendingRemoval] = useState<ChatContact | null>(null);

  const historyFor = (client: ChatContact) =>
    hires.filter((hire) => hire.clientId === client.id || hire.client === client.name);
  const liveCount = clients.filter((client) =>
    historyFor(client).some((hire) => hire.status === "upcoming" || hire.status === "active"),
  ).length;
  const lifetime = clients.reduce(
    (total, client) => total + historyFor(client).reduce((sum, hire) => sum + hire.price, 0),
    0,
  );

  function requestRemoval(client: ChatContact) {
    const live = historyFor(client).filter(
      (hire) => hire.status === "upcoming" || hire.status === "active",
    );
    if (live.length) {
      setNoticeOk(false);
      setNotice(
        `${client.name} still has ${live.length} live hire${live.length === 1 ? "" : "s"}. Cancel or finish ${live.length === 1 ? "it" : "them"} before removing the account.`,
      );
      return;
    }
    setPendingRemoval(client);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Sales account"
        title="Client accounts"
        description="Accounts, hire history, and the next follow-up for every client you book for."
        action={
          <div className="panel-actions">
            <Tag tone="accent">{clients.length} clients</Tag>
            <Button size="sm" onClick={() => setDialog({ mode: "add" })}>
              <Plus />
              New client
            </Button>
          </div>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <CircleAlert />}
          {notice}
        </Notice>
      )}

      <div className="metric-grid">
        <Metric
          label="Client accounts"
          value={String(clients.length)}
          caption="Contacts you can book and follow up"
          icon={<Building2 />}
        />
        <Metric
          label="Live relationships"
          value={String(liveCount)}
          caption="Clients with an upcoming or running hire"
          tone={liveCount ? "info" : "neutral"}
          icon={<CalendarClock />}
        />
        <Metric
          label="Booked lifetime"
          value={money(lifetime)}
          caption="Value of hires tied to these accounts"
          icon={<Banknote />}
        />
      </div>

      <div className="ops-grid two wide-left">
        <Panel title="Clients" subtitle="Chat, edit, or remove an account">
          <div className="record-list">
            {clients.map((client) => {
              const history = historyFor(client);
              const value = history.reduce((total, hire) => total + hire.price, 0);
              const live = history.filter(
                (hire) => hire.status === "upcoming" || hire.status === "active",
              ).length;
              return (
                <div className="record-row client-row" key={client.id}>
                  <div className="account-row-main">
                    <span className="account-avatar kind-client">
                      {client.photo ? <img src={client.photo} alt="" /> : initialsOf(client.name)}
                    </span>
                    <span className="account-copy">
                      <strong>{client.name}</strong>{" "}
                      <small>
                        {client.ref} · {client.handle} · {client.phone}
                      </small>
                      <small>
                        {history.length} hire{history.length === 1 ? "" : "s"} · {money(value)}{" "}
                        booked
                        {live ? ` · ${live} live` : ""}
                      </small>
                    </span>
                  </div>
                  <div className="approval-actions">
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/chat/$contactId" params={{ contactId: client.id }}>
                        <MessageCircle />
                        Chat
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        sendChat(
                          client.id,
                          "Your quote is ready. Reply here to confirm the dates and we will place a driver.",
                        );
                        setNoticeOk(true);
                        setNotice(`Quote reminder sent to ${client.name}.`);
                      }}
                    >
                      <Send />
                      Quote
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDialog({ mode: "edit", client })}
                    >
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => requestRemoval(client)}>
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
            {!clients.length && (
              <div className="empty-state compact">
                <Building2 />
                <h3>No client accounts yet</h3>
                <p>Add the first account to keep quotes and hire history together.</p>
                <Button size="sm" onClick={() => setDialog({ mode: "add" })}>
                  <Plus />
                  New client
                </Button>
              </div>
            )}
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Client hires" subtitle="Most recent first">
            <div className="record-list">
              {hires.slice(0, 6).map((hire) => (
                <div className="record-row" key={hire.id}>
                  <span>
                    <strong>{hire.client}</strong>{" "}
                    <small>
                      {hire.destination} · starts {formatDate(hire.startOn)}
                    </small>
                  </span>
                  <span className="record-fine">
                    <strong>{money(hire.price)}</strong>
                    <Tag tone={hireTone[hire.status]}>{hire.status}</Tag>
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      {dialog && (
        <ClientDialog
          {...(dialog.mode === "edit" ? { client: dialog.client } : {})}
          onClose={(message) => {
            setDialog(null);
            if (message) {
              setNoticeOk(true);
              setNotice(message);
            }
          }}
        />
      )}

      {pendingRemoval && (
        <ConfirmDialog
          title={`Remove ${pendingRemoval.name}?`}
          description={`${pendingRemoval.handle} loses access and the session thread is cleared. Completed and cancelled hire records stay in the pipeline.`}
          confirmLabel="Remove client"
          onClose={() => setPendingRemoval(null)}
          onConfirm={() => {
            removePartner(pendingRemoval.id);
            setNoticeOk(true);
            setNotice(`${pendingRemoval.name} removed. Hire history stays on file.`);
            setPendingRemoval(null);
          }}
        />
      )}
    </DriverShell>
  );
}

function ClientDialog({
  client,
  onClose,
}: {
  client?: ChatContact;
  onClose: (message: string) => void;
}) {
  const { addPartner, updatePartner } = useDriverState();
  const [name, setName] = useState(client?.name ?? "");
  const [phone, setPhone] = useState(
    client && client.phone !== "No phone added" ? client.phone : "",
  );
  const [note, setNote] = useState(
    client?.label.includes(" · ") ? client.label.split(" · ").slice(1).join(" · ") : "Hire client",
  );
  const [photo, setPhoto] = useState(client?.photo ?? "");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>{client ? `Edit ${client.name}` : "New client account"}</DialogTitle>
        <DialogDescription>
          The handle and account reference are assigned when the account is created and stay fixed.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError("Add the client or company name.");
              return;
            }
            if (client) {
              const result = updatePartner(client.id, {
                name: name.trim(),
                kind: "client",
                phone: phone.trim(),
                contactNote: note.trim(),
                photo,
              });
              if (!result.ok) {
                setError(result.error);
                return;
              }
              onClose(`${name.trim()} updated · ${client.handle} · ${client.ref}`);
              return;
            }
            const partner = addPartner({
              name: name.trim(),
              kind: "client",
              phone: phone.trim(),
              contactNote: note.trim(),
              ...(photo ? { photo } : {}),
            });
            if (!partner) {
              setError("Your role cannot create client accounts.");
              return;
            }
            onClose(`${partner.name} created · ${partner.handle} · ${partner.ref}`);
          }}
        >
          <Field label="Client or company name">
            <Input
              value={name}
              maxLength={60}
              placeholder="e.g. Delta Beverages"
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field label="Phone" hint="Kept on the account card for quick follow-ups.">
            <Input
              value={phone}
              maxLength={30}
              placeholder="+263 …"
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field label="Account note" hint="What this client books with the fleet.">
            <Input
              value={note}
              maxLength={80}
              placeholder="Corporate shuttle, wedding hire…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Client logo or contact photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Upload a logo or contact photo."
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <Check />
            {client ? "Save client" : "Create client"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SupportPage() {
  const {
    drivers,
    partners,
    threads,
    unread,
    assignments,
    cashRecords,
    sendChat,
    markChatRead,
    supportTickets,
  } = useDriverState();
  const [notice, setNotice] = useState("");
  const [contactId, setContactId] = useState("");
  const [reply, setReply] = useState("");

  const contacts = [
    ...drivers.map((driver) => ({
      id: driver.id,
      name: driver.name,
      kind: "Driver" as const,
      detail: driver.vehicle ?? "No vehicle",
      online: driver.status === "online",
    })),
    ...partners
      .filter((partner) => partner.kind === "client" || partner.kind === "workshop")
      .map((partner) => ({
        id: partner.id,
        name: partner.name,
        kind: partner.kind === "client" ? ("Client" as const) : ("Workshop" as const),
        detail: partner.handle,
        online: partner.online,
      })),
  ];
  const needsReply = contacts.filter((contact) => (unread[contact.id] ?? 0) > 0);
  const online = drivers.filter((driver) => driver.status === "online");
  const onTrip = assignments.filter((assignment) => assignment.status === "active");
  const owed = cashTotals(cashRecords);
  const tickets = ticketTotals(supportTickets);
  const ticketQueue = supportTickets
    .filter(isTicketOpen)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));

  const activeContact = contacts.find((contact) => contact.id === contactId);

  function quick(contact: string, text: string) {
    sendChat(contact, text);
    markChatRead(contact);
    setNotice(`Reply sent and thread marked read.`);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Support account"
        title="Support desk"
        description="Driver chats, live trips, and cash follow-ups — answer drivers without leaving the desk."
        action={
          <Tag tone={needsReply.length ? "warn" : "success"}>{needsReply.length} waiting</Tag>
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
          label="Waiting on a reply"
          value={String(needsReply.length)}
          caption={`${Object.values(unread).reduce((total, value) => total + value, 0)} unread messages`}
          tone={needsReply.length ? "warn" : "success"}
          icon={<MessageCircle />}
        />
        <Metric
          label="Drivers online"
          value={`${online.length}/${drivers.length}`}
          caption="Availability from the driver app"
          icon={<Navigation />}
        />
        <Metric
          label="Active trips"
          value={String(onTrip.length)}
          caption="Started and not completed"
          icon={<Truck />}
        />
        <Metric
          label="Open tickets"
          value={String(tickets.active)}
          caption={`${tickets.overdue} past SLA · ${tickets.urgent} urgent`}
          tone={tickets.overdue ? "danger" : tickets.active ? "warn" : "success"}
          icon={<LifeBuoy />}
        />
      </div>

      <div className="ops-grid two wide-left">
        <Panel title="Needs a reply" subtitle="Unread driver and client messages">
          <div className="record-list">
            {needsReply.map((contact) => (
              <div className="record-row" key={contact.id}>
                <span className="record-identity">
                  <span className="avatar">{initialsOf(contact.name)}</span>
                  <span>
                    <strong>{contact.name}</strong>{" "}
                    <small>
                      {contact.kind} · {contact.detail}
                    </small>
                  </span>
                </span>
                <span className="row-actions">
                  <Tag tone="warn">{unread[contact.id]} unread</Tag>
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/chat/$contactId" params={{ contactId: contact.id }}>
                      Open
                    </Link>
                  </Button>
                </span>
              </div>
            ))}
            {!needsReply.length && (
              <div className="empty-state compact">
                <Check />
                <h3>Inbox is clear</h3>
                <p>Every driver and client thread is read.</p>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/support/drivers">
                    Driver roster
                    <ChevronRight />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Send a reply" subtitle="Write the update, choose the thread, send once">
          <div className="ops-form">
            <Field label="Thread">
              <Choice
                label="Thread"
                value={contactId}
                onChange={setContactId}
                options={[
                  { value: "", label: "Choose a driver or client" },
                  ...contacts.map((contact) => ({
                    value: contact.id,
                    label: `${contact.name} · ${contact.kind}`,
                  })),
                ]}
              />
            </Field>
            <Field
              label="Message"
              hint={
                activeContact
                  ? `Sending to ${activeContact.name} · ${activeContact.detail}`
                  : undefined
              }
            >
              <Input
                value={reply}
                maxLength={160}
                placeholder="Tell the driver what happens next, then send."
                onChange={(event) => setReply(event.target.value)}
              />
            </Field>
            <Button
              disabled={!contactId || !reply.trim()}
              onClick={() => {
                if (!contactId || !reply.trim()) return;
                quick(contactId, reply.trim());
                setReply("");
              }}
            >
              <Send />
              Send reply
            </Button>
          </div>
          <div className="panel-note">
            <ShieldCheck />
            <p>Replies post to the shared thread. Nothing is sent by SMS or WhatsApp here.</p>
          </div>
        </Panel>
      </div>

      <div className="ops-grid two">
        <Panel title="On the road" subtitle="Support can see progress without calling dispatch">
          <div className="record-list">
            {onTrip.map((assignment) => {
              const driver = drivers.find((item) => item.id === assignment.driverId);
              return (
                <div className="record-row" key={assignment.id}>
                  <span>
                    <strong>
                      {driver?.name ?? assignment.driverId} → {assignment.destination}
                    </strong>{" "}
                    <small>
                      {assignment.kind} · {assignment.days} {assignment.days === 1 ? "day" : "days"}{" "}
                      · {money(assignment.fare)}
                    </small>
                  </span>
                  <Tag tone="success">{assignment.startedAt}</Tag>
                </div>
              );
            })}
            {!onTrip.length && <p className="muted-copy">No trips are running right now.</p>}
          </div>
        </Panel>

        <Panel title="Cash follow-ups" subtitle="Drivers with cash still out">
          <div className="record-list">
            {drivers
              .map((driver) => ({
                driver,
                cash: cashForDriver(driver.id, cashRecords).filter(
                  (record) => record.status !== "banked",
                ),
              }))
              .filter((row) => row.cash.length)
              .map(({ driver, cash }) => {
                const total = cash.reduce((sum, record) => sum + record.amount, 0);
                const sent = (threads[driver.id] ?? []).some(
                  (message) =>
                    message.mine && message.text === "Please hand in your cash before cut-off.",
                );
                return (
                  <div className="record-row" key={driver.id}>
                    <span>
                      <strong>{driver.name}</strong>{" "}
                      <small>
                        {cash.length} record{cash.length === 1 ? "" : "s"} · {money(total)}{" "}
                        outstanding
                      </small>
                    </span>
                    <Button
                      size="sm"
                      variant={sent ? "secondary" : "outline"}
                      disabled={sent}
                      onClick={() => quick(driver.id, "Please hand in your cash before cut-off.")}
                    >
                      {sent ? <Check /> : <Send />}
                      {sent ? "Notified" : "Remind"}
                    </Button>
                  </div>
                );
              })}
          </div>
          <p className="muted-copy">{money(owed.outstanding)} outstanding across the fleet.</p>
          <Button variant="outline" asChild>
            <Link to="/support/drivers">
              Driver roster
              <ChevronRight />
            </Link>
          </Button>
        </Panel>
      </div>

      <Panel
        title="Support tickets"
        subtitle="Tracked separately from chat threads"
        action={
          <Tag tone={tickets.overdue ? "danger" : tickets.active ? "warn" : "success"}>
            {tickets.active} active
          </Tag>
        }
      >
        <div className="record-list">
          {ticketQueue.slice(0, 5).map((ticket) => (
            <div className="record-row" key={ticket.id}>
              <span>
                <strong>{ticket.subject}</strong>{" "}
                <small>
                  {ticket.id} · {ticket.requester} · {ticket.category} ·{" "}
                  {ticketStatusLabel[ticket.status]}
                </small>
                <small>{ticketDueLabel(ticket)}</small>
              </span>
              <span className="record-fine">
                <Tag tone={priorityTone[ticket.priority]}>{ticket.priority}</Tag>
              </span>
            </div>
          ))}
          {!ticketQueue.length && (
            <div className="empty-state compact">
              <LifeBuoy />
              <h3>No open tickets</h3>
              <p>Chat threads are handled. Any logged issue will show up here.</p>
              <Button size="sm" variant="outline" asChild>
                <Link to="/support/tickets">
                  Ticket queue
                  <ChevronRight />
                </Link>
              </Button>
            </div>
          )}
        </div>
        <div className="panel-note">
          <LifeBuoy />
          <p>
            A chat reply does not close a ticket. The queue keeps the owner and resolution on file.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/support/tickets">
            Open ticket queue
            <ChevronRight />
          </Link>
        </Button>
      </Panel>
    </DriverShell>
  );
}

export function SupportDriversPage() {
  const { drivers, vehicles, assignments, cashRecords, checks, faults, sendChat, markChatRead } =
    useDriverState();
  const [notice, setNotice] = useState("");

  const roster = drivers.map((driver) => {
    const vehicle = vehicles.find((item) => item.id === driver.vehicleId);
    const assignment = assignmentForDriver(driver.id, assignments);
    const owed = cashForDriver(driver.id, cashRecords)
      .filter((record) => record.status !== "banked")
      .reduce((total, record) => total + record.amount, 0);
    const check = checks.find((item) => item.driverId === driver.id && item.date === SAMPLE_TODAY);
    const open = vehicle ? openFaults(faults, vehicle.id).length : 0;
    return {
      driver,
      vehicle,
      assignment,
      owed,
      check,
      open,
      needsAttention: !check || check.result !== "cleared" || owed > 0 || open > 0,
    };
  });
  const groups = [
    {
      key: "attention",
      label: "Needs attention",
      hint: "Pre-trip, cash, or a vehicle fault to clear",
      items: roster.filter((row) => row.needsAttention),
    },
    {
      key: "assigned",
      label: "On assignment",
      hint: "Cleared drivers already on a job",
      items: roster.filter((row) => !row.needsAttention && row.assignment),
    },
    {
      key: "available",
      label: "Available",
      hint: "Cleared and ready for dispatch",
      items: roster.filter((row) => !row.needsAttention && !row.assignment),
    },
  ];

  function driverCard(row: (typeof roster)[number]) {
    const { driver, vehicle, assignment, owed, check, open } = row;
    return (
      <div className="driver-card" key={driver.id}>
        <span className="avatar">{initialsOf(driver.name)}</span>
        <span className="driver-card-copy">
          <strong>{driver.name}</strong>{" "}
          <small>
            {driver.id} · {vehicle?.plate ?? driver.vehicle} · {driver.status}
          </small>
          <small>
            {assignment ? `${assignment.kind} to ${assignment.destination}` : "No assignment"} ·
            check {check ? (check.result === "cleared" ? "cleared" : "blocked") : "missing"}
          </small>
        </span>
        <span className="driver-card-side">
          <Tag tone={owed ? "warn" : "success"}>{owed ? money(owed) : "Cash clear"}</Tag>
          {open > 0 && (
            <Tag tone="danger">
              {open} issue{open === 1 ? "" : "s"}
            </Tag>
          )}
          <Tag tone={driver.status === "online" ? "success" : "neutral"}>{driver.status}</Tag>
        </span>
        <span className="row-actions">
          <Button size="sm" variant="outline" asChild>
            <a href={`tel:${driver.phone.replace(/\s/g, "")}`} aria-label={`Call ${driver.name}`}>
              <Phone />
              Call
            </a>
          </Button>
          <Button size="sm" variant="ghost" asChild>
            <Link to="/chat/$contactId" params={{ contactId: driver.id }}>
              <MessageCircle />
              Chat
            </Link>
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              sendChat(
                driver.id,
                "Support desk here. Reply with your status and we'll take it from there.",
              );
              markChatRead(driver.id);
              setNotice(`Support check-in sent to ${driver.name}.`);
            }}
          >
            <Send />
            Check in
          </Button>
        </span>
      </div>
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Support account"
        title="Driver roster"
        description="Who needs a nudge, who is on a job, and who is free for dispatch."
        action={
          <Tag tone="success">
            {drivers.filter((driver) => driver.status === "online").length} online
          </Tag>
        }
      />

      {notice && (
        <Notice>
          <Check />
          {notice}
        </Notice>
      )}

      <div className="chunk-groups">
        {groups.map((group) => (
          <div className="chunk-group" key={group.key}>
            <div className="chunk-head">
              <div>
                <h3>{group.label}</h3>
                <small className="chunk-hint">{group.hint}</small>
              </div>
              <span className="group-count">{group.items.length}</span>
            </div>
            {group.items.length ? (
              <div className="record-list card-list">
                {group.items.map((row) => driverCard(row))}
              </div>
            ) : (
              <p className="muted-copy">No drivers in this group.</p>
            )}
          </div>
        ))}
      </div>
    </DriverShell>
  );
}

export function WorkshopPage() {
  const {
    vehicles,
    faults,
    garageVisits,
    assets,
    jobCards,
    partOrders,
    partners,
    staff,
    setFaultStatus,
    setJobStatus,
    createJobCard,
    updateJobCard,
    createPartOrder,
    setPartOrderStatus,
    logService,
  } = useDriverState();
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState("");
  const [odometer, setOdometer] = useState("");
  const [garage, setGarage] = useState("");
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [error, setError] = useState("");
  const [jobOpen, setJobOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobVehicleId, setJobVehicleId] = useState("");
  const [jobFaultId, setJobFaultId] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDetail, setJobDetail] = useState("");
  const [jobGarage, setJobGarage] = useState("");
  const [jobEstimate, setJobEstimate] = useState("");
  const [jobLabour, setJobLabour] = useState("");
  const [jobMechanic, setJobMechanic] = useState("");
  const [jobPhoto, setJobPhoto] = useState("");
  const [jobPhotoName, setJobPhotoName] = useState("");
  const [jobError, setJobError] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderJobId, setOrderJobId] = useState("");
  const [orderSupplierId, setOrderSupplierId] = useState("");
  const [orderDescription, setOrderDescription] = useState("");
  const [orderQty, setOrderQty] = useState("1");
  const [orderUnitCost, setOrderUnitCost] = useState("");
  const [orderExpected, setOrderExpected] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [orderError, setOrderError] = useState("");
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);

  const queue = [...faults]
    .filter((fault) => fault.status !== "fixed")
    .sort((a, b) => {
      const weight = { high: 0, medium: 1, low: 2 };
      return weight[a.severity] - weight[b.severity];
    });
  const due = vehicles.filter((vehicle) => serviceState(vehicle).tone !== "ok");
  const totals = jobTotals(jobCards, partOrders);
  const spend =
    garageVisits.reduce((total, visit) => total + visit.cost, 0) +
    assets.reduce((total, asset) => total + asset.cost, 0);
  const suppliers = partners.filter((partner) => partner.kind === "supplier");
  const mechanics = [...new Set(["Joseph Mhaka", ...staff.map((member) => member.name)])];
  const workshopLead = staff.find((member) => member.role === "mechanic")?.name ?? "Joseph Mhaka";
  const orderableJobs = jobCards.filter(
    (job) => job.status !== "done" && job.status !== "collected",
  );
  const outstandingOrders = partOrders
    .filter(isOrderOutstanding)
    .sort((a, b) => (a.expectedOn ?? a.requestedOn).localeCompare(b.expectedOn ?? b.requestedOn));
  const settledOrders = partOrders
    .filter((order) => !isOrderOutstanding(order))
    .sort((a, b) => b.requestedOn.localeCompare(a.requestedOn))
    .slice(0, 6);
  const stages = [
    {
      key: "live",
      label: "In the workshop",
      hint: "In the bay or waiting on a part",
      items: jobCards
        .filter((job) => job.status === "in_bay" || job.status === "waiting_parts")
        .sort((a, b) => a.openedOn.localeCompare(b.openedOn)),
    },
    {
      key: "booked",
      label: "Booked in",
      hint: "Scheduled but not started",
      items: jobCards
        .filter((job) => job.status === "booked")
        .sort((a, b) => a.openedOn.localeCompare(b.openedOn)),
    },
    {
      key: "ready",
      label: "Ready to collect",
      hint: "Work done, vehicle not yet released",
      items: jobCards.filter((job) => job.status === "done"),
    },
    {
      key: "collected",
      label: "Collected",
      hint: "Closed on the vehicle record",
      items: jobCards
        .filter((job) => job.status === "collected")
        .sort((a, b) => (b.collectedOn ?? b.openedOn).localeCompare(a.collectedOn ?? a.openedOn))
        .slice(0, 4),
    },
  ];
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);
  const selectedJobVehicle = vehicles.find((vehicle) => vehicle.id === jobVehicleId);
  const jobFaultOptions = faults.filter(
    (fault) =>
      fault.vehicleId === jobVehicleId &&
      fault.status !== "fixed" &&
      !jobCards.some((job) => job.faultId === fault.id && job.status !== "collected"),
  );
  const orderSupplier = suppliers.find((supplier) => supplier.id === orderSupplierId);
  const cancelOrder = partOrders.find((order) => order.id === cancelOrderId) ?? null;

  function advance(fault: Fault) {
    const next: Fault["status"] = fault.status === "open" ? "in garage" : "fixed";
    const result = setFaultStatus(fault.id, next);
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? next === "fixed"
          ? `${fault.title} marked fixed. The garage visit and expense were recorded.`
          : `${fault.title} moved into the bay.`
        : result.error,
    );
  }

  function openNewJob(fault?: Fault) {
    setEditingJobId(null);
    setJobVehicleId(fault?.vehicleId ?? "");
    setJobFaultId(fault?.id ?? "");
    setJobTitle(fault?.title ?? "");
    setJobDetail(fault?.note ?? "");
    setJobGarage(fault?.garage ?? "");
    setJobEstimate(fault ? String(fault.estimate) : "");
    setJobLabour("");
    setJobMechanic(workshopLead);
    setJobPhoto("");
    setJobPhotoName("");
    setJobError("");
    setJobOpen(true);
  }

  function openEditJob(job: JobCard) {
    setEditingJobId(job.id);
    setJobVehicleId(job.vehicleId);
    setJobFaultId(job.faultId ?? "");
    setJobTitle(job.title);
    setJobDetail(job.detail);
    setJobGarage(job.garage);
    setJobEstimate(String(job.estimate));
    setJobLabour(String(job.labourCost));
    setJobMechanic(job.mechanic);
    setJobPhoto(job.photo ?? "");
    setJobPhotoName(job.photoName ?? "");
    setJobError("");
    setJobOpen(true);
  }

  function saveJob() {
    const estimate = Number(jobEstimate || 0);
    const labourCost = Number(jobLabour || 0);
    const payload = {
      title: jobTitle,
      detail: jobDetail,
      garage: jobGarage,
      estimate,
      labourCost,
      mechanic: jobMechanic,
      ...(jobPhoto ? { photo: jobPhoto, photoName: jobPhotoName } : {}),
    };
    const result = editingJobId
      ? updateJobCard(editingJobId, payload)
      : createJobCard({
          vehicleId: jobVehicleId,
          ...payload,
          ...(jobFaultId ? { faultId: jobFaultId } : {}),
        });
    if (!result.ok) {
      setJobError(result.error);
      return;
    }
    setNoticeOk(true);
    setNotice(
      editingJobId
        ? `${editingJobId} updated.`
        : `${result.id} opened as booked. Starting it moves the vehicle into the bay.`,
    );
    setJobOpen(false);
  }

  function moveJob(job: JobCard, status: JobStatus) {
    const result = setJobStatus(job.id, status);
    setNoticeOk(result.ok);
    const messages: Record<JobStatus, string> = {
      booked: `${job.id} is booked in.`,
      in_bay: `${job.id} is in the bay. The vehicle is withdrawn from dispatch.`,
      waiting_parts: `${job.id} is waiting on parts. Order the part and receive it to unblock the job.`,
      done: `${job.id} marked done. The garage visit, expense, and fault record were written.`,
      collected: `${job.id} collected. The vehicle is released and the invoice is on file.`,
    };
    setNotice(result.ok ? messages[status] : result.error);
  }

  function openOrder(jobId?: string) {
    setOrderJobId(jobId ?? "");
    setOrderSupplierId(suppliers[0]?.id ?? "");
    setOrderDescription("");
    setOrderQty("1");
    setOrderUnitCost("");
    setOrderExpected("");
    setOrderNote("");
    setOrderError("");
    setOrderOpen(true);
  }

  function saveOrder() {
    const result = createPartOrder({
      jobId: orderJobId,
      supplierId: orderSupplierId,
      description: orderDescription,
      quantity: Number(orderQty || 0),
      unitCost: Number(orderUnitCost || 0),
      ...(orderExpected ? { expectedOn: orderExpected } : {}),
      ...(orderNote ? { note: orderNote } : {}),
    });
    if (!result.ok) {
      setOrderError(result.error);
      return;
    }
    setNoticeOk(true);
    setNotice(
      `${result.id} requested from ${orderSupplier?.name ?? "the supplier"}. Receiving it adds the part to ${orderJobId}.`,
    );
    setOrderOpen(false);
  }

  function advanceOrder(order: PartOrder, status: PartOrderStatus) {
    const result = setPartOrderStatus(order.id, status);
    setNoticeOk(result.ok);
    setNotice(
      result.ok
        ? status === "received"
          ? `${order.id} received. ${order.description} is now on ${order.jobId}.`
          : `${order.id} marked ${partStatusLabel[status].toLowerCase()}.`
        : result.error,
    );
  }

  function jobRow(job: JobCard) {
    const vehicle = vehicles.find((item) => item.id === job.vehicleId);
    const outstanding = partOrders.filter(
      (order) => order.jobId === job.id && isOrderOutstanding(order),
    ).length;
    return (
      <div className="record-row" key={job.id}>
        <span>
          <strong>
            {job.mechanic} · {job.title}
          </strong>{" "}
          <small>
            {vehicle?.plate ?? job.vehicleId} · {job.id} · {job.garage} · opened{" "}
            {formatDate(job.openedOn)}
          </small>
          <small>{job.detail}</small>
          <small>
            Estimate {money(job.estimate)} · labour {money(job.labourCost)} · parts{" "}
            {money(jobPartsCost(job))} · total {money(jobTotal(job))}
          </small>
          <small>
            {job.faultId ? `Fault ${job.faultId} · ` : ""}
            {job.invoice
              ? `${job.invoice}${job.completedOn ? ` · done ${formatDate(job.completedOn)}` : ""}`
              : "No invoice yet"}
            {job.collectedOn ? ` · collected ${formatDate(job.collectedOn)}` : ""}
          </small>
          {job.photo && <AttachmentLink value={job.photo} name={job.photoName} label="Job sheet" />}
        </span>
        <span className="record-fine">
          <Tag tone={jobStatusTone[job.status]}>{jobStatusLabel[job.status]}</Tag>
          {outstanding > 0 && (
            <Tag tone="warn">
              {outstanding} part{outstanding === 1 ? "" : "s"} out
            </Tag>
          )}
        </span>
        <div className="approval-actions">
          {job.status === "booked" && (
            <Button size="sm" onClick={() => moveJob(job, "in_bay")}>
              Start
            </Button>
          )}
          {job.status === "in_bay" && (
            <Button size="sm" variant="outline" onClick={() => moveJob(job, "waiting_parts")}>
              Wait parts
            </Button>
          )}
          {(job.status === "in_bay" || job.status === "waiting_parts") && (
            <Button size="sm" onClick={() => moveJob(job, "done")}>
              Done
            </Button>
          )}
          {job.status === "waiting_parts" && (
            <Button size="sm" variant="outline" onClick={() => moveJob(job, "in_bay")}>
              Resume
            </Button>
          )}
          {job.status === "done" && (
            <Button size="sm" onClick={() => moveJob(job, "collected")}>
              Collected
            </Button>
          )}
          {job.status !== "collected" && (
            <Button size="sm" variant="ghost" onClick={() => openEditJob(job)}>
              <Pencil />
              Edit
            </Button>
          )}
        </div>
      </div>
    );
  }

  function orderRow(order: PartOrder) {
    const vehicle = vehicles.find((item) => item.id === order.vehicleId);
    const lineTotal = order.quantity * order.unitCost;
    return (
      <div className="record-row" key={order.id}>
        <span>
          <strong>
            {order.description} × {order.quantity}
          </strong>{" "}
          <small>
            {order.id} · {order.jobId} · {vehicle?.plate ?? order.vehicleId} · {order.supplier}
          </small>
          <small>
            {money(lineTotal)} · requested {formatDate(order.requestedOn)} by {order.requestedBy}
            {order.expectedOn ? ` · expected ${formatDate(order.expectedOn)}` : ""}
            {order.receivedOn ? ` · received ${formatDate(order.receivedOn)}` : ""}
          </small>
          {order.note && <small>{order.note}</small>}
        </span>
        <span className="record-fine">
          <Tag tone={partStatusTone[order.status]}>{partStatusLabel[order.status]}</Tag>
        </span>
        <div className="approval-actions">
          {order.status === "requested" && (
            <Button size="sm" variant="outline" onClick={() => advanceOrder(order, "approved")}>
              Approve
            </Button>
          )}
          {(order.status === "requested" || order.status === "approved") && (
            <Button size="sm" variant="outline" onClick={() => advanceOrder(order, "ordered")}>
              Ordered
            </Button>
          )}
          {order.status === "ordered" && (
            <Button size="sm" onClick={() => advanceOrder(order, "received")}>
              Receive
            </Button>
          )}
          {isOrderOutstanding(order) && (
            <Button size="sm" variant="ghost" onClick={() => setCancelOrderId(order.id)}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    );
  }

  function bookService() {
    if (!selectedVehicle) {
      setError("Choose the vehicle you serviced.");
      return;
    }
    const km = Number(odometer);
    if (!Number.isFinite(km) || km <= 0) {
      setError("Enter the odometer reading after the service.");
      return;
    }
    const bill = Number(cost);
    if (!Number.isFinite(bill) || bill < 0) {
      setError("Enter what the service cost.");
      return;
    }
    logService({
      vehicleId: selectedVehicle.id,
      date: SAMPLE_TODAY,
      odometer: km,
      garage: garage.trim() || "Fleet garage",
      cost: bill,
      note: note.trim(),
      ...(photo ? { photo, photoName } : {}),
    });
    setNoticeOk(true);
    setNotice(
      `${selectedVehicle.plate} serviced at ${garage.trim() || "the fleet garage"}. The next service date is recalculated.`,
    );
    setServiceOpen(false);
    setVehicleId("");
    setOdometer("");
    setGarage("");
    setCost("");
    setNote("");
    setPhoto("");
    setPhotoName("");
    setError("");
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Workshop account"
        title="Service bay"
        description="Job cards, parts orders, faults, and service due in one place — each job follows the vehicle from booked to collected."
        action={
          <Button onClick={() => openNewJob()}>
            <Plus />
            New job card
          </Button>
        }
      />

      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <CircleAlert />}
          {notice}
        </Notice>
      )}

      <div className="metric-grid">
        <Metric
          label="Open job cards"
          value={String(totals.active)}
          caption={`${totals.inBay} in bay · ${totals.waitingParts} waiting parts`}
          tone={totals.active ? "warn" : "success"}
          icon={<ClipboardList />}
        />
        <Metric
          label="Ready to collect"
          value={String(totals.ready)}
          caption={
            totals.ready ? "Work done, waiting on the driver" : "Nothing waiting at the gate"
          }
          tone={totals.ready ? "info" : "success"}
          icon={<Check />}
        />
        <Metric
          label="Parts on order"
          value={String(totals.outstandingOrders)}
          caption={`${money(totals.orderedValue)} committed · ${partOrders.length} orders on file`}
          tone={totals.outstandingOrders ? "warn" : "success"}
          icon={<Package />}
        />
        <Metric
          label="Maintenance spend"
          value={money(spend)}
          caption={`${garageVisits.length} garage visits · ${assets.length} parts fitted`}
          icon={<Receipt />}
        />
      </div>

      <div className="ops-grid two wide-left">
        <Panel
          title="Job cards"
          subtitle={`${jobCards.length} jobs on file · ${totals.active} active`}
          action={
            <Button size="sm" onClick={() => openNewJob()}>
              <Plus />
              New job
            </Button>
          }
        >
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
                  <div className="record-list">{stage.items.map((job) => jobRow(job))}</div>
                ) : (
                  <p className="muted-copy">
                    {stage.key === "live"
                      ? "No vehicle is in the bay right now."
                      : stage.key === "booked"
                        ? "Nothing is booked ahead."
                        : stage.key === "ready"
                          ? "No finished job is waiting to be collected."
                          : "No collected jobs on file yet."}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="panel-note">
            <ShieldCheck />
            <p>
              One card follows each vehicle through the bay; done writes the visit, expense, and
              fault once.
            </p>
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="Parts orders"
            subtitle="Supplier, cost, and where each part is"
            action={
              <Button size="sm" onClick={() => openOrder()}>
                <Plus />
                Order part
              </Button>
            }
          >
            <div className="chunk-groups">
              <div className="chunk-group">
                <div className="chunk-head">
                  <div>
                    <h3>Outstanding</h3>
                    <small className="chunk-hint">Requested, approved, or on order</small>
                  </div>
                  <span className="group-count">{outstandingOrders.length}</span>
                </div>
                {outstandingOrders.length ? (
                  <div className="record-list">
                    {outstandingOrders.map((order) => orderRow(order))}
                  </div>
                ) : (
                  <p className="muted-copy">No parts are outstanding.</p>
                )}
              </div>
              <div className="chunk-group">
                <div className="chunk-head">
                  <div>
                    <h3>Received &amp; cancelled</h3>
                    <small className="chunk-hint">Kept on the job and expense record</small>
                  </div>
                  <span className="group-count">{settledOrders.length}</span>
                </div>
                {settledOrders.length ? (
                  <div className="record-list">{settledOrders.map((order) => orderRow(order))}</div>
                ) : (
                  <p className="muted-copy">No settled orders yet.</p>
                )}
              </div>
            </div>
          </Panel>

          <Panel title="Service due" subtitle="Book the next visit before the interval runs out">
            <div className="record-list">
              {due.map((vehicle) => {
                const state = serviceState(vehicle);
                return (
                  <div className="record-row" key={vehicle.id}>
                    <span>
                      <strong>{vehicle.plate}</strong>{" "}
                      <small>
                        Last {formatDate(vehicle.service.lastOn)} ·{" "}
                        {vehicle.odometer.toLocaleString()} km · {vehicle.service.garage}
                      </small>
                    </span>
                    <Tag tone={state.tone === "overdue" ? "danger" : "warn"}>{state.label}</Tag>
                  </div>
                );
              })}
              {!due.length && (
                <p className="muted-copy">Every vehicle is inside its service window.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <div className="ops-grid two">
        <Panel
          title="Fault queue"
          subtitle="Reported by drivers, owner, or compliance"
          action={
            <Button size="sm" variant="outline" onClick={() => openNewJob()}>
              <Plus />
              Job card
            </Button>
          }
        >
          <div className="record-list">
            {queue.map((fault) => {
              const vehicle = vehicles.find((item) => item.id === fault.vehicleId);
              const linkedJob = jobCards.find(
                (job) => job.faultId === fault.id && job.status !== "collected",
              );
              return (
                <div className="record-row" key={fault.id}>
                  <span>
                    <strong>
                      {vehicle?.plate ?? fault.vehicleId} · {fault.title}
                    </strong>{" "}
                    <small>
                      {fault.id} · {fault.reportedOn} · {fault.note ?? "No note"}
                    </small>
                    <small>Estimate {money(fault.estimate)}</small>
                    {fault.photo && <AttachmentLink value={fault.photo} label="Issue photo" />}
                  </span>
                  <span className="record-fine">
                    <Tag tone={severityTone[fault.severity]}>{fault.severity}</Tag>{" "}
                    <Tag tone={faultTone[fault.status]}>{fault.status}</Tag>
                    {linkedJob && <Tag tone="info">{linkedJob.id}</Tag>}
                  </span>
                  <div className="approval-actions">
                    {linkedJob ? (
                      <Button size="sm" variant="outline" onClick={() => openEditJob(linkedJob)}>
                        <Pencil />
                        Open job
                      </Button>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" onClick={() => openNewJob(fault)}>
                          <ClipboardList />
                          Job card
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => advance(fault)}>
                          {fault.status === "open" ? "Take into bay" : "Mark fixed"}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            {!queue.length && <p className="muted-copy">The bay is clear. No open faults.</p>}
          </div>
        </Panel>

        <Panel title="Garage visits" subtitle="Work, invoice, and cost on the vehicle record">
          <div className="record-list">
            {garageVisits.slice(0, 5).map((visit) => {
              const vehicle = vehicles.find((item) => item.id === visit.vehicleId);
              return (
                <div className="record-row" key={visit.id}>
                  <span>
                    <strong>
                      {vehicle?.plate ?? visit.vehicleId} · {visit.work}
                    </strong>{" "}
                    <small>
                      {visit.garage} · {formatDate(visit.date)} · {visit.invoice}
                    </small>
                    {visit.photo && (
                      <AttachmentLink value={visit.photo} name={visit.photoName} label="Invoice" />
                    )}
                  </span>
                  <strong className="record-amount">{money(visit.cost)}</strong>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <Panel
        title="Tyres, batteries, and parts"
        subtitle="Fitted per vehicle with supplier and cost"
        action={
          <Button size="sm" variant="outline" onClick={() => setServiceOpen(true)}>
            <Wrench />
            Log service
          </Button>
        }
      >
        <div className="record-list grid-list">
          {assets.map((asset) => {
            const vehicle = vehicles.find((item) => item.id === asset.vehicleId);
            return (
              <div className="record-row" key={asset.id}>
                <span>
                  <strong>{asset.description}</strong>{" "}
                  <small>
                    {vehicle?.plate ?? asset.vehicleId} · {asset.kind} · {asset.supplier} ·{" "}
                    {formatDate(asset.fittedOn)}
                  </small>
                </span>
                <strong className="record-amount">{money(asset.cost)}</strong>
              </div>
            );
          })}
        </div>
      </Panel>

      {serviceOpen && (
        <Dialog open onOpenChange={(value) => !value && setServiceOpen(false)}>
          <DialogContent>
            <DialogTitle>Log a service</DialogTitle>
            <DialogDescription>
              The vehicle record, expenses, and next service date update together.
            </DialogDescription>
            <div className="ops-form">
              <Field label="Vehicle">
                <Choice
                  label="Vehicle"
                  value={vehicleId}
                  onChange={setVehicleId}
                  options={[
                    { value: "", label: "Choose vehicle" },
                    ...vehicles.map((vehicle) => ({
                      value: vehicle.id,
                      label: `${vehicle.plate} · ${vehicle.odometer.toLocaleString()} km`,
                    })),
                  ]}
                />
              </Field>
              <div className="form-split">
                <Field label="Odometer after service">
                  <Input
                    inputMode="numeric"
                    value={odometer}
                    placeholder={selectedVehicle ? String(selectedVehicle.odometer) : "0"}
                    onChange={(event) => {
                      setOdometer(event.target.value.replace(/[^\d]/g, ""));
                      setError("");
                    }}
                  />
                </Field>
                <Field label="Cost (USD)">
                  <Input
                    inputMode="decimal"
                    value={cost}
                    placeholder="0.00"
                    onChange={(event) => {
                      setCost(event.target.value.replace(/[^\d.]/g, ""));
                      setError("");
                    }}
                  />
                </Field>
              </div>
              <Field label="Garage">
                <Input
                  value={garage}
                  maxLength={60}
                  placeholder="Kaguvi Auto"
                  onChange={(event) => setGarage(event.target.value)}
                />
              </Field>
              <Field label="Work done">
                <Input
                  value={note}
                  maxLength={120}
                  placeholder="Oil, filters, front pads"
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
                hint="Photograph the invoice or upload the PDF."
              />
              {error && <p className="form-error">{error}</p>}
              <div className="row-actions">
                <Button variant="outline" onClick={() => setServiceOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={bookService}>
                  <Wrench />
                  Save service
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {jobOpen && (
        <Dialog open onOpenChange={(value) => !value && setJobOpen(false)}>
          <DialogContent>
            <DialogTitle>{editingJobId ? `Edit ${editingJobId}` : "New job card"}</DialogTitle>
            <DialogDescription>
              The job card holds the work, the bay, the mechanic, and every part ordered for it.
              Completing it writes the expense once.
            </DialogDescription>
            <div className="ops-form">
              {editingJobId ? (
                <p className="muted-copy">
                  {selectedJobVehicle?.plate ?? jobVehicleId}
                  {jobFaultId ? ` · ${jobFaultId}` : " · no linked fault"}
                </p>
              ) : (
                <>
                  <Field label="Vehicle">
                    <Choice
                      label="Vehicle"
                      value={jobVehicleId}
                      onChange={(value) => {
                        setJobVehicleId(value);
                        setJobFaultId("");
                      }}
                      options={[
                        { value: "", label: "Choose vehicle" },
                        ...vehicles.map((vehicle) => ({
                          value: vehicle.id,
                          label: `${vehicle.plate} · ${vehicle.odometer.toLocaleString()} km`,
                        })),
                      ]}
                    />
                  </Field>
                  <Field label="Linked fault">
                    <Choice
                      label="Linked fault"
                      value={jobFaultId}
                      onChange={setJobFaultId}
                      options={[
                        {
                          value: "",
                          label: jobVehicleId ? "No linked fault" : "Choose a vehicle first",
                        },
                        ...jobFaultOptions.map((fault) => ({
                          value: fault.id,
                          label: `${fault.id} · ${fault.title}`,
                        })),
                      ]}
                    />
                  </Field>
                </>
              )}
              <Field label="Work">
                <Input
                  value={jobTitle}
                  maxLength={90}
                  placeholder="Front brake pads and discs"
                  onChange={(event) => {
                    setJobTitle(event.target.value);
                    setJobError("");
                  }}
                />
              </Field>
              <Field label="Instructions for the bay">
                <Input
                  value={jobDetail}
                  maxLength={180}
                  placeholder="What to inspect, replace, or test"
                  onChange={(event) => setJobDetail(event.target.value)}
                />
              </Field>
              <Field label="Garage or bay">
                <Input
                  value={jobGarage}
                  maxLength={60}
                  placeholder="Kaguvi Auto"
                  onChange={(event) => {
                    setJobGarage(event.target.value);
                    setJobError("");
                  }}
                />
              </Field>
              <div className="form-split">
                <Field label="Estimate (USD)">
                  <Input
                    inputMode="decimal"
                    value={jobEstimate}
                    placeholder="0.00"
                    onChange={(event) => {
                      setJobEstimate(event.target.value.replace(/[^\d.]/g, ""));
                      setJobError("");
                    }}
                  />
                </Field>
                <Field label="Labour cost (USD)">
                  <Input
                    inputMode="decimal"
                    value={jobLabour}
                    placeholder="0.00"
                    onChange={(event) => {
                      setJobLabour(event.target.value.replace(/[^\d.]/g, ""));
                      setJobError("");
                    }}
                  />
                </Field>
              </div>
              <Field label="Mechanic">
                <Choice
                  label="Mechanic"
                  value={jobMechanic}
                  onChange={setJobMechanic}
                  options={mechanics.map((name) => ({ value: name, label: name }))}
                />
              </Field>
              <EvidencePicker
                label="Job sheet or photo"
                allowFiles
                value={jobPhoto || undefined}
                name={jobPhotoName || undefined}
                onChange={(value, fileName) => {
                  setJobPhoto(value);
                  setJobPhotoName(fileName);
                }}
                hint="Photograph the fault or attach the job sheet."
              />
              {jobError && <p className="form-error">{jobError}</p>}
              <div className="row-actions">
                <Button variant="outline" onClick={() => setJobOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveJob}>
                  <ClipboardList />
                  {editingJobId ? "Save changes" : "Open job card"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {orderOpen && (
        <Dialog open onOpenChange={(value) => !value && setOrderOpen(false)}>
          <DialogContent>
            <DialogTitle>Order a part</DialogTitle>
            <DialogDescription>
              The order sits on the job card until it is received, then its cost joins the repair.
            </DialogDescription>
            <div className="ops-form">
              <Field label="Job card">
                <Choice
                  label="Job card"
                  value={orderJobId}
                  onChange={setOrderJobId}
                  options={[
                    { value: "", label: "Choose job card" },
                    ...orderableJobs.map((job) => ({
                      value: job.id,
                      label: `${job.id} · ${vehicles.find((item) => item.id === job.vehicleId)?.plate ?? job.vehicleId} · ${job.title}`,
                    })),
                  ]}
                />
              </Field>
              <Field label="Supplier">
                <Choice
                  label="Supplier"
                  value={orderSupplierId}
                  onChange={setOrderSupplierId}
                  options={[
                    { value: "", label: "Choose supplier" },
                    ...suppliers.map((supplier) => ({
                      value: supplier.id,
                      label: supplier.name,
                    })),
                  ]}
                />
              </Field>
              <Field label="Part">
                <Input
                  value={orderDescription}
                  maxLength={80}
                  placeholder="Gearbox rebuild kit"
                  onChange={(event) => {
                    setOrderDescription(event.target.value);
                    setOrderError("");
                  }}
                />
              </Field>
              <div className="form-split">
                <Field label="Quantity">
                  <Input
                    inputMode="numeric"
                    value={orderQty}
                    onChange={(event) => {
                      setOrderQty(event.target.value.replace(/[^\d]/g, ""));
                      setOrderError("");
                    }}
                  />
                </Field>
                <Field label="Unit cost (USD)">
                  <Input
                    inputMode="decimal"
                    value={orderUnitCost}
                    placeholder="0.00"
                    onChange={(event) => {
                      setOrderUnitCost(event.target.value.replace(/[^\d.]/g, ""));
                      setOrderError("");
                    }}
                  />
                </Field>
              </div>
              <Field label="Expected">
                <Input
                  type="date"
                  min={SAMPLE_TODAY}
                  value={orderExpected}
                  onChange={(event) => setOrderExpected(event.target.value)}
                />
              </Field>
              <Field label="Note">
                <Input
                  value={orderNote}
                  maxLength={100}
                  placeholder="Supplier reference or delivery note"
                  onChange={(event) => setOrderNote(event.target.value)}
                />
              </Field>
              {orderError && <p className="form-error">{orderError}</p>}
              <div className="row-actions">
                <Button variant="outline" onClick={() => setOrderOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveOrder}>
                  <Package />
                  Request part
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {cancelOrder && (
        <ConfirmDialog
          title={`Cancel ${cancelOrder.id}?`}
          description={`${cancelOrder.description} from ${cancelOrder.supplier} will be closed. The job card is not charged.`}
          confirmLabel="Cancel order"
          onConfirm={() => {
            advanceOrder(cancelOrder, "cancelled");
            setCancelOrderId(null);
          }}
          onClose={() => setCancelOrderId(null)}
        />
      )}
    </DriverShell>
  );
}

export function AccountingPage() {
  const {
    drivers,
    cashRecords,
    expenses,
    settlements,
    reconciliationRuns,
    hires,
    settings,
    markCashBanked,
    bankAllCash,
    runReconciliation,
    settleSettlement,
  } = useDriverState();
  const [notice, setNotice] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>("all");
  const [reconOpen, setReconOpen] = useState(false);
  const [reconNote, setReconNote] = useState("");
  const [reconError, setReconError] = useState("");

  const cash = cashTotals(cashRecords);
  const unbanked = cashRecords.filter(
    (record) => record.status === "pending" || record.status === "overdue",
  );
  const pending = settlements.find((item) => item.status === "pending");
  const spend = expensesTotal(expenses);

  const ledger = buildLedger({
    trips: sampleTrips,
    hires,
    expenses,
    cashRecords,
    settlements,
    drivers,
  });
  const visibleLedger = filterLedger(ledger, ledgerFilter);
  const totals = ledgerTotals(visibleLedger);
  const recon = cashReconciliation({
    trips: sampleTrips,
    cashRecords,
  });
  const snapshot = reconciliationSnapshot({
    trips: sampleTrips,
    cashRecords,
    settlements,
    expenses,
  });
  const ledgerGroups = visibleLedger.reduce<{ date: string; entries: LedgerEntry[] }[]>(
    (groups, entry) => {
      const group = groups[groups.length - 1];
      if (group && group.date === entry.date) group.entries.push(entry);
      else groups.push({ date: entry.date, entries: [entry] });
      return groups;
    },
    [],
  );

  function saveReconciliation() {
    const result = runReconciliation(reconNote);
    if (!result.ok) {
      setReconError(result.error);
      return;
    }
    setReconOpen(false);
    setReconNote("");
    setReconError("");
    setNotice(
      `${result.id} recorded. ${recon.exceptions} exception${recon.exceptions === 1 ? "" : "s"} carried into the audit trail.`,
    );
  }

  function exportLedger() {
    if (!visibleLedger.length) {
      setNotice("Nothing to export in this view.");
      return;
    }
    const file = ledgerFileName();
    const blob = new Blob([`\uFEFF${ledgerCsv(visibleLedger)}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice(`${visibleLedger.length} ledger entries exported to ${file}.`);
  }

  const reconTone = (status: "matched" | "short" | "over" | "no trips") =>
    status === "matched"
      ? ("success" as const)
      : status === "no trips"
        ? ("neutral" as const)
        : ("warn" as const);
  const reconLabel = (status: "matched" | "short" | "over" | "no trips") =>
    status === "matched"
      ? "Matched"
      : status === "short"
        ? "Short"
        : status === "over"
          ? "Over"
          : "No cash trips";

  return (
    <DriverShell>
      <OpsHeading
        label="Accounting account"
        title="Banking desk"
        description="Driver cash, company settlements, and spend reconciled in one ledger."
        action={<Tag tone={unbanked.length ? "warn" : "success"}>{unbanked.length} to bank</Tag>}
      />

      {notice && (
        <Notice>
          <Check />
          {notice}
        </Notice>
      )}

      <div className="money-hero">
        <div className="money-hero-main">
          <span className="money-bank">
            <Building2 />
          </span>
          <div>
            <p className="eyebrow">Settlement account</p>
            <h2>
              {companyAccount.bank} {companyAccount.masked}
            </h2>
            <p>
              {companyAccount.name} · {companyAccount.settlement}
            </p>
          </div>
        </div>
        <div className="money-hero-stats">
          <div>
            <span>Pending settlement</span>
            <strong>{money(pending?.amount ?? 0)}</strong>{" "}
            <small>{pending?.reference ?? "No pending batch"}</small>
          </div>
          <div>
            <span>Cash not banked</span>
            <strong>{money(cash.outstanding)}</strong>{" "}
            <small>{cash.overdue ? `${money(cash.overdue)} overdue` : "Within the window"}</small>
          </div>
          <div>
            <span>Spend recorded</span>
            <strong>{money(spend)}</strong> <small>{expenses.length} expense entries</small>
          </div>
        </div>
      </div>

      <div className="payout-note">
        <Wallet />
        <div>
          <strong>Payout routing</strong>
          <p>
            {DEMO_AS_OF_LABEL}. Earnings and hire income settle into {companyAccount.bank}{" "}
            {companyAccount.masked}. This workspace records cash positions; it does not pay drivers
            directly.
          </p>
        </div>
        <Tag tone="info">Company account only</Tag>
      </div>

      <Panel
        title="General ledger"
        subtitle="Every money event from trips, hires, spend, cash, and bank batches"
        action={
          <Button size="sm" variant="outline" onClick={exportLedger}>
            <Download />
            Export ledger
          </Button>
        }
      >
        <div className="ledger-filter">
          <div className="segmented" role="group" aria-label="Ledger view">
            {(
              [
                { value: "all", label: "All" },
                { value: "income", label: "Income" },
                { value: "spend", label: "Spend" },
                { value: "cash", label: "Cash" },
                { value: "bank", label: "Bank" },
              ] as { value: LedgerFilter; label: string }[]
            ).map((option) => (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={ledgerFilter === option.value ? "secondary" : "ghost"}
                aria-pressed={ledgerFilter === option.value}
                onClick={() => setLedgerFilter(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <span className="ledger-count">{visibleLedger.length} entries</span>
        </div>
        {ledgerGroups.length ? (
          <div className="chunk-groups">
            {ledgerGroups.map((group) => (
              <div className="chunk-group" key={group.date}>
                <div className="chunk-head">
                  <div>
                    <h3>{formatDate(group.date)}</h3>
                    <small className="chunk-hint">
                      {group.date === SAMPLE_TODAY
                        ? "Today"
                        : new Date(`${group.date}T00:00:00`).toLocaleDateString("en-GB", {
                            weekday: "long",
                          })}
                    </small>
                  </div>
                  <span className="group-count">{group.entries.length}</span>
                </div>
                <div className="record-list">
                  {group.entries.map((entry) => (
                    <div className="record-row" key={entry.id}>
                      <span>
                        <strong>{entry.label}</strong>{" "}
                        <small>
                          {entry.id} · {entry.detail}
                        </small>
                      </span>
                      <span className="record-fine">
                        <strong className={`ledger-amount ${entry.direction}`}>
                          {entry.direction === "in" ? "+" : entry.direction === "out" ? "−" : ""}
                          {money(entry.amount)}
                        </strong>
                        <Tag
                          tone={
                            entry.status === "pending"
                              ? "warn"
                              : entry.direction === "in"
                                ? "success"
                                : entry.direction === "out"
                                  ? "neutral"
                                  : "info"
                          }
                        >
                          {entry.status === "pending"
                            ? `Pending · ${entry.account}`
                            : entry.account}
                        </Tag>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted-copy">No ledger entries match this view.</p>
        )}
        <div className="ledger-totals">
          <div>
            <span>Money in</span>
            <strong className="in">{money(totals.income)}</strong>
          </div>
          <div>
            <span>Money out</span>
            <strong className="out">−{money(totals.spend)}</strong>
          </div>
          <div>
            <span>Net</span>
            <strong className={totals.net < 0 ? "out" : "in"}>
              {totals.net < 0 ? "−" : ""}
              {money(Math.abs(totals.net))}
            </strong>
          </div>
          <div>
            <span>Pending</span>
            <strong>{money(totals.pending)}</strong>
          </div>
        </div>
      </Panel>

      <div className="ops-grid two wide-left">
        <Panel
          title="Banking queue"
          subtitle="Driver cash written up in the driver app"
          action={
            <Button
              size="sm"
              disabled={!unbanked.length}
              onClick={() => {
                const result = bankAllCash();
                setNotice(
                  result.count
                    ? `${money(result.total)} from ${result.count} record${result.count === 1 ? "" : "s"} banked to the company account.`
                    : "Nothing is waiting to be banked.",
                );
              }}
            >
              <Check />
              Bank all
            </Button>
          }
        >
          <div className="cash-list">
            {cashRecords.map((record) => {
              const driver = drivers.find((item) => item.id === record.driverId);
              return (
                <div className={`cash-row ${record.status}`} key={record.id}>
                  <span className={`cash-state ${record.status}`} aria-hidden="true">
                    {record.status === "overdue" || record.status === "disputed" ? (
                      <CircleAlert />
                    ) : (
                      <KeyRound />
                    )}
                  </span>
                  <span className="cash-copy">
                    <strong>{driver?.name ?? record.driverId}</strong>{" "}
                    <small>
                      {record.id} · {record.reference} · {formatDate(record.date)} ·{" "}
                      {record.recordedBy}
                    </small>
                    {record.disputeNote && (
                      <small className="cash-dispute">Disputed · {record.disputeNote}</small>
                    )}
                  </span>
                  <span className="cash-amount">
                    <strong>{money(record.amount)}</strong>
                    <Tag
                      tone={
                        record.status === "banked"
                          ? "success"
                          : record.status === "overdue" || record.status === "disputed"
                            ? "danger"
                            : "warn"
                      }
                    >
                      {record.status}
                    </Tag>
                  </span>
                  {record.status === "banked" ? (
                    <span className="cash-done">
                      <Check /> Banked
                    </span>
                  ) : awaitingTier2(record) ? (
                    <Tag tone="warn">Owner/admin signature</Tag>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const result = markCashBanked(record.id);
                        setNotice(
                          result.ok
                            ? result.held
                              ? `${money(record.amount)} from ${driver?.name ?? record.driverId} counted. Held for an owner or admin Tier-2 signature.`
                              : `${money(record.amount)} from ${driver?.name ?? record.driverId} banked to the company account.`
                            : result.error,
                        );
                      }}
                    >
                      {needsTier2(settings.approvals, record.amount)
                        ? "Count cash"
                        : record.status === "disputed"
                          ? "Confirm & bank"
                          : "Mark banked"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="Cash reconciliation"
            subtitle={`${formatDate(SAMPLE_TODAY)} · fares against driver hand-ins`}
            action={
              <Button
                size="sm"
                onClick={() => {
                  setReconError("");
                  setReconNote("");
                  setReconOpen(true);
                }}
              >
                <Scale />
                Reconcile
              </Button>
            }
          >
            <div className="recon-strip">
              <div>
                <span>Expected</span>
                <strong>{money(recon.expected)}</strong>
              </div>
              <div>
                <span>Counted</span>
                <strong>{money(recon.counted)}</strong>
              </div>
              <div>
                <span>Variance</span>
                <strong className={recon.variance === 0 ? "" : "warn"}>
                  {recon.variance === 0
                    ? money(0)
                    : `${recon.variance > 0 ? "+" : "−"}${money(Math.abs(recon.variance))}`}
                </strong>
              </div>
              <div>
                <span>Exceptions</span>
                <strong>{recon.exceptions}</strong>
              </div>
            </div>
            {recon.rows.length ? (
              <div className="record-list">
                {recon.rows.map((row) => {
                  const driver = drivers.find((item) => item.id === row.driverId);
                  return (
                    <div className="record-row" key={row.driverId}>
                      <span>
                        <strong>{driver?.name ?? row.driverId}</strong>{" "}
                        <small>
                          {row.expected
                            ? `${money(row.expected)} in recorded cash fares`
                            : "No cash fares on file"}{" "}
                          · {money(row.banked)} banked
                        </small>
                      </span>
                      <span className="record-fine">
                        <strong>{money(row.counted)}</strong>
                        <Tag tone={reconTone(row.status)}>{reconLabel(row.status)}</Tag>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="muted-copy">No cash movement on file today.</p>
            )}
            <p className="muted-copy">
              Expected comes from sample trips paid in cash; counted is what drivers handed in
              today.
            </p>
            {reconciliationRuns.length > 0 && (
              <div className="recon-runs">
                <span className="eyebrow">Recent runs</span>
                {reconciliationRuns.slice(0, 2).map((run) => (
                  <div className="recon-run" key={run.id}>
                    <span>
                      <strong>
                        {run.id} · {run.by}
                      </strong>{" "}
                      <small>{run.note}</small>
                    </span>
                    <Tag tone={run.exceptions ? "warn" : "success"}>
                      {run.exceptions ? `${run.exceptions} open` : "Clean"}
                    </Tag>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Settlements" subtitle="Wallet fares and bank batches">
            <div className="settlement-list">
              {settlements.map((settlement) => (
                <div className="settlement-row" key={settlement.id}>
                  <span>
                    <strong>{money(settlement.amount)}</strong>{" "}
                    <small>
                      {formatDate(settlement.date)} · {settlement.reference}
                    </small>
                  </span>
                  <span className="settlement-meta">
                    {settlement.status === "settled" ? (
                      <Tag tone="success">settled</Tag>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const result = settleSettlement(settlement.id);
                          setNotice(
                            result.ok
                              ? `${money(settlement.amount)} ${settlement.id} matched to the company account.`
                              : result.error,
                          );
                        }}
                      >
                        <Check />
                        Mark settled
                      </Button>
                    )}
                    <small>{settlement.destination}</small>
                  </span>
                </div>
              ))}
            </div>
            <p className="muted-copy">
              {snapshot.pendingSettlements > 0
                ? `${money(snapshot.pendingSettlements)} is still in transit.`
                : "All settlements are cleared."}
            </p>
          </Panel>

          <Panel title="Recent spend" subtitle="Recorded against the company account">
            <div className="record-list">
              {[...expenses]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 6)
                .map((expense) => {
                  return (
                    <div className="record-row" key={expense.id}>
                      <span>
                        <strong>
                          {expense.category} · {expense.note}
                        </strong>{" "}
                        <small>
                          {formatDate(expense.date)} · {expense.paidFrom} · proof {expense.proof}
                        </small>
                      </span>
                      <strong className="record-amount">{money(expense.amount)}</strong>
                    </div>
                  );
                })}
            </div>
            <Button variant="outline" asChild>
              <Link to="/money">
                <Receipt />
                Full money ledger
              </Link>
            </Button>
          </Panel>
        </div>
      </div>

      <Panel title="Audit trail" subtitle="Banking and expense proof across accounts">
        <div className="record-list">
          {[
            ...settlements.map((settlement) => ({
              id: settlement.id,
              label: `Settlement ${settlement.status}`,
              detail: `${settlement.destination} · ${settlement.reference}`,
              amount: settlement.amount,
              tone: settlement.status === "settled" ? ("success" as const) : ("warn" as const),
            })),
            ...cashRecords
              .filter((record) => record.status === "banked")
              .map((record) => ({
                id: record.id,
                label: "Cash banked",
                detail: `${record.reference} · ${record.recordedBy}`,
                amount: record.amount,
                tone: "success" as const,
              })),
          ]
            .slice(0, 6)
            .map((row) => (
              <div className="record-row" key={row.id}>
                <span>
                  <strong>{row.label}</strong>{" "}
                  <small>
                    {row.id} · {row.detail}
                  </small>
                </span>
                <span className="record-fine">
                  <strong>{money(row.amount)}</strong>
                  <Tag tone={row.tone}>{row.tone === "success" ? "Settled" : "Pending"}</Tag>
                </span>
              </div>
            ))}
        </div>
      </Panel>

      {reconOpen && (
        <Dialog open onOpenChange={(value) => !value && setReconOpen(false)}>
          <DialogContent>
            <DialogTitle>Close today's reconciliation</DialogTitle>
            <DialogDescription>
              This matches recorded cash fares against driver hand-ins for{" "}
              {formatDate(SAMPLE_TODAY)}. The run is saved with its variance and exceptions.
            </DialogDescription>
            <div className="ops-form">
              <div className="recon-strip">
                <div>
                  <span>Expected</span>
                  <strong>{money(snapshot.cash.expected)}</strong>
                </div>
                <div>
                  <span>Counted</span>
                  <strong>{money(snapshot.cash.counted)}</strong>
                </div>
                <div>
                  <span>Variance</span>
                  <strong className={snapshot.cash.variance === 0 ? "" : "warn"}>
                    {snapshot.cash.variance === 0
                      ? money(0)
                      : `${snapshot.cash.variance > 0 ? "+" : "−"}${money(Math.abs(snapshot.cash.variance))}`}
                  </strong>
                </div>
                <div>
                  <span>Exceptions</span>
                  <strong>{snapshot.cash.exceptions}</strong>
                </div>
              </div>
              <Field label="Note" hint="Explain what was matched or what still needs chasing.">
                <Input
                  value={reconNote}
                  maxLength={120}
                  placeholder="Cash counted against bank slip 5513"
                  onChange={(event) => {
                    setReconNote(event.target.value);
                    setReconError("");
                  }}
                />
              </Field>
              <p className="muted-copy">
                Spend today {money(snapshot.spendToday)} across {snapshot.spendCount} entr
                {snapshot.spendCount === 1 ? "y" : "ies"} · {money(snapshot.pendingSettlements)} in
                transit.
              </p>
              {reconError && <p className="form-error">{reconError}</p>}
              <div className="row-actions">
                <Button variant="outline" onClick={() => setReconOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={saveReconciliation}>
                  <Scale />
                  Record reconciliation
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </DriverShell>
  );
}
