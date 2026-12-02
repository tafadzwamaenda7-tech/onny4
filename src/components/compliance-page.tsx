import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  FileCheck2,
  Satellite,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { AttachmentLink } from "@/components/evidence-picker";
import { DriverDocumentDialog } from "@/components/driver-document-dialog";
import { Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { VerificationApprovalsPanel } from "@/components/ride-ops";
import { RenewDialog } from "@/components/fleet-pages";
import {
  complianceAlerts,
  daysUntil,
  DEMO_AS_OF_LABEL,
  expiryLabel,
  expiryTagTone,
  expiryTone,
  money,
  SAMPLE_TODAY,
  serviceState,
  type ComplianceDocument,
  type DriverDocument,
} from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function RechargeDialog({
  vehicleId,
  onClose,
}: {
  vehicleId: string;
  onClose: (recharged: boolean) => void;
}) {
  const { vehicles, rechargeTracker } = useDriverState();
  const vehicle = vehicles.find((item) => item.id === vehicleId);
  const defaultDate = (() => {
    const date = new Date(`${SAMPLE_TODAY}T00:00:00`);
    date.setMonth(date.getMonth() + 1);
    return date.toISOString().slice(0, 10);
  })();
  const [expiresOn, setExpiresOn] = useState(defaultDate);
  if (!vehicle) return null;

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Recharge tracker</DialogTitle>
        <DialogDescription>
          {vehicle.plate} · {vehicle.tracker.id} · {vehicle.tracker.provider}
        </DialogDescription>
        <div className="profile-row">
          <span>Monthly amount</span>
          <strong>{money(vehicle.tracker.monthlyUsd)} · EcoCash</strong>
        </div>
        <Field label="New expiry">
          <Input
            type="date"
            min={SAMPLE_TODAY}
            value={expiresOn}
            onChange={(event) => setExpiresOn(event.target.value)}
          />
        </Field>
        <Button
          onClick={() => {
            rechargeTracker(vehicle.id, expiresOn);
            onClose(true);
          }}
        >
          <Satellite />
          Recharge now
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function CompliancePage() {
  const {
    vehicles,
    documents,
    checks,
    drivers,
    driverDocuments,
    activeRole,
    setTrackerAutoRecharge,
  } = useDriverState();
  const [renewing, setRenewing] = useState<ComplianceDocument | null>(null);
  const [recharging, setRecharging] = useState<string | null>(null);
  const [driverDoc, setDriverDoc] = useState<{
    driverId: string;
    document?: DriverDocument;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const canManageDriverDocs = can(activeRole, "driverdocs.manage");

  const alerts = complianceAlerts(vehicles, documents);
  const warnings = alerts.filter((alert) => alert.tone !== "ok");
  const overdue = warnings.filter((alert) => alert.tone === "overdue");
  const soon = warnings.filter((alert) => alert.tone === "critical" || alert.tone === "soon");
  const trackers = vehicles.map((vehicle) => ({
    vehicle,
    days: daysUntil(vehicle.tracker.expiresOn),
  }));
  const serviceDue = vehicles.filter((vehicle) => serviceState(vehicle).tone !== "ok");
  const recentChecks = checks.slice(0, 6);
  const driverDocWarnings = driverDocuments.filter((doc) => expiryTone(doc.expiresOn) !== "ok");

  const vehicleLink = (id: string) => (
    <Link to="/fleet/$vehicleId" params={{ vehicleId: id }} className="inline-link">
      Open file
      <ChevronRight />
    </Link>
  );

  const expiryGroupDefs: Array<{
    key: "overdue" | "critical" | "soon";
    label: string;
    caption: string;
    items: typeof warnings;
  }> = [
    {
      key: "overdue",
      label: "Overdue · renew now",
      caption: "Blocked from the next trip until renewed",
      items: warnings.filter((alert) => alert.tone === "overdue"),
    },
    {
      key: "critical",
      label: "Due in 7 days",
      caption: "Renew this week",
      items: warnings.filter((alert) => alert.tone === "critical"),
    },
    {
      key: "soon",
      label: "Due in 30 days",
      caption: "Line up renewals",
      items: warnings.filter((alert) => alert.tone === "soon"),
    },
  ];

  const expiryGroups = expiryGroupDefs.filter((group) => group.items.length > 0);

  const warningRow = (warning: (typeof warnings)[number]) => (
    <div className={`expiry-row ${warning.tone}`} key={warning.id}>
      <span className="expiry-icon">
        {warning.source === "Tracker" ? <Satellite /> : <FileCheck2 />}
      </span>
      <span className="expiry-copy">
        <strong>{warning.label}</strong>{" "}
        <small>
          {warning.vehicle} · {warning.source.toLowerCase()}
        </small>
      </span>
      <span className="expiry-date">
        <Tag tone={expiryTagTone(warning.tone)}>{expiryLabel(warning.date)}</Tag>
        <small>{formatDate(warning.date)}</small>
      </span>
      {warning.docId ? (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const doc = documents.find((item) => item.id === warning.docId);
            if (doc) setRenewing(doc);
          }}
        >
          Renew
        </Button>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setRecharging(warning.vehicleId)}>
          Recharge
        </Button>
      )}
      {vehicleLink(warning.vehicleId)}
    </div>
  );

  return (
    <DriverShell>
      <OpsHeading
        label="Attention system"
        title="Compliance & service"
        description="Overdue and upcoming certificates, trackers, and service — with the action for each."
        action={
          <Button variant="outline" asChild>
            <Link to="/fleet">
              <FileCheck2 />
              Vehicle files
            </Link>
          </Button>
        }
      />

      {notice && (
        <Notice>
          <Check />
          {notice}
        </Notice>
      )}

      <div className="recon-strip">
        <div>
          <span>Overdue</span>
          <strong className={overdue.length ? "warn" : undefined}>
            {String(overdue.length)}
          </strong>{" "}
          <small>Renew before the next trip</small>
        </div>
        <div>
          <span>Due in 30 days</span>
          <strong>{String(soon.length)}</strong> <small>Fitness, insurance, trackers</small>
        </div>
        <div>
          <span>Live trackers</span>
          <strong className={vehicles.every((v) => v.tracker.active) ? undefined : "warn"}>
            {vehicles.filter((v) => v.tracker.active).length}/{vehicles.length}
          </strong>{" "}
          <small>Positions visible in Dispatch</small>
        </div>
        <div>
          <span>Service due</span>
          <strong className={serviceDue.length ? "warn" : undefined}>
            {String(serviceDue.length)}
          </strong>{" "}
          <small>Based on km and time</small>
        </div>
      </div>

      <div className="ops-grid two wide-left">
        <Panel
          title="Expiry radar"
          subtitle={
            overdue.length || soon.length
              ? `${overdue.length} overdue · ${soon.length} due within 30 days. Renew before dispatch.`
              : "Nothing overdue. Certificates and trackers are current."
          }
          action={<Tag tone={overdue.length ? "danger" : "success"}>{warnings.length} open</Tag>}
        >
          <div className="chunk-groups">
            {expiryGroups.map((group) => (
              <section className="chunk-group" key={group.key}>
                <div className="chunk-head">
                  <span>
                    <Tag tone={expiryTagTone(group.key)}>{group.items.length}</Tag>
                    <strong>{group.label}</strong>
                  </span>
                  <small>{group.caption}</small>
                </div>
                {group.items.map(warningRow)}
              </section>
            ))}
            {!warnings.length && (
              <div className="empty-state compact">
                <ShieldCheck />
                <h3>Everything current</h3>
                <p>No documents or trackers need attention.</p>
              </div>
            )}
          </div>
        </Panel>

        <div className="stack">
          <Panel
            title="Service due"
            subtitle="Past due or nearing the interval — book a garage slot"
          >
            <div className="record-list">
              {serviceDue.map((vehicle) => {
                const service = serviceState(vehicle);
                return (
                  <div className="record-row" key={vehicle.id}>
                    <span>
                      <strong>{vehicle.plate}</strong>{" "}
                      <small>
                        Last {formatDate(vehicle.service.lastOn)} ·{" "}
                        {vehicle.service.lastOdometer.toLocaleString()} km
                      </small>
                    </span>
                    <span className="record-fine">
                      <Tag tone={service.tone === "overdue" ? "danger" : "warn"}>
                        {service.label}
                      </Tag>
                      {vehicleLink(vehicle.id)}
                    </span>
                  </div>
                );
              })}
              {!serviceDue.length && (
                <p className="muted-copy">All vehicles are within service interval.</p>
              )}
            </div>
          </Panel>

          <Panel
            title="Tracker controls"
            subtitle="Recharge before a lapse; auto-recharge renews expired trackers"
          >
            <div className="tracker-list">
              {trackers.map(({ vehicle, days }) => (
                <div className="tracker-row" key={vehicle.id}>
                  <span>
                    <strong>{vehicle.plate}</strong>{" "}
                    <small>
                      {vehicle.tracker.id} · last ping {vehicle.tracker.lastPing}
                    </small>
                  </span>
                  <span className="tracker-expiry">
                    <Tag
                      tone={vehicle.tracker.active ? (days <= 7 ? "warn" : "success") : "danger"}
                    >
                      {vehicle.tracker.active ? expiryLabel(vehicle.tracker.expiresOn) : "Expired"}
                    </Tag>
                    <label className="mini-toggle">
                      <Switch
                        checked={vehicle.tracker.autoRecharge}
                        aria-label={`${vehicle.plate} EcoCash auto-recharge`}
                        onCheckedChange={(value) => {
                          setNotice(setTrackerAutoRecharge(vehicle.id, value));
                        }}
                      />
                      <span>{vehicle.tracker.autoRecharge ? "Auto on" : "Auto off"}</span>
                    </label>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Recharge tracker for ${vehicle.plate}`}
                    onClick={() => setRecharging(vehicle.id)}
                  >
                    Recharge
                  </Button>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <div className="payout-note">
        <Clock3 />
        <div>
          <strong>{DEMO_AS_OF_LABEL}</strong>
          <p>
            EcoCash recharges are simulated. Auto-recharge renews an expired tracker and logs a
            Tracker expense; with it off, the tracker stays inactive until it is recharged.
          </p>
        </div>
        <Tag tone="info">Simulated wallet</Tag>
      </div>

      <div className="chunk-head">
        <h3>Secondary records</h3>
        <small>Document wallet and pre-trip checks</small>
      </div>

      <Panel
        title="Driver document wallet"
        subtitle="Renew expired or expiring documents so dispatch can clear drivers"
        action={
          <Tag tone={driverDocWarnings.length ? "warn" : "success"}>
            {driverDocWarnings.length} of {driverDocuments.length} need attention
          </Tag>
        }
      >
        <div className="chunk-groups">
          {drivers.map((driver) => {
            const docs = driverDocuments
              .filter((doc) => doc.driverId === driver.id)
              .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
            const expired = docs.filter((doc) => expiryTone(doc.expiresOn) === "overdue").length;
            return (
              <section className="chunk-group roomy" key={driver.id}>
                <div className="chunk-head">
                  <span>
                    <strong>{driver.name}</strong>
                    <span className="group-count">{docs.length}</span>
                  </span>
                  <span className="chunk-head-actions">
                    <Tag
                      tone={
                        expired
                          ? "danger"
                          : docs.some((doc) => expiryTone(doc.expiresOn) !== "ok")
                            ? "warn"
                            : "success"
                      }
                    >
                      {expired
                        ? `${expired} expired`
                        : docs.length
                          ? "Wallet current"
                          : "No documents"}
                    </Tag>
                    {canManageDriverDocs && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Add a document for ${driver.name}`}
                        onClick={() => setDriverDoc({ driverId: driver.id })}
                      >
                        + Add
                      </Button>
                    )}
                  </span>
                </div>
                {docs.map((doc) => {
                  const tone = expiryTone(doc.expiresOn);
                  return (
                    <div className="expiry-row" key={doc.id}>
                      <span className={`expiry-icon ${tone}`}>
                        <FileCheck2 />
                      </span>
                      <span className="expiry-copy">
                        <strong>{doc.kind}</strong>{" "}
                        <small>
                          {doc.reference} · {doc.issuer}
                        </small>
                        {doc.photo && (
                          <AttachmentLink value={doc.photo} label={`${doc.kind} copy`} />
                        )}
                      </span>
                      <span className="expiry-date">
                        <Tag tone={expiryTagTone(tone)}>{expiryLabel(doc.expiresOn)}</Tag>
                        <small>{formatDate(doc.expiresOn)}</small>
                      </span>
                      {canManageDriverDocs && (
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Renew ${doc.kind} for ${driver.name}`}
                          onClick={() => setDriverDoc({ driverId: driver.id, document: doc })}
                        >
                          Renew
                        </Button>
                      )}
                    </div>
                  );
                })}
                {!docs.length && (
                  <p className="muted-copy">
                    No licence or certificate is on file for {driver.name}. Add one so dispatch can
                    see it before the first trip.
                  </p>
                )}
              </section>
            );
          })}
        </div>
        <div className="panel-note">
          <ShieldCheck />
          <p>
            Drivers upload their own documents; owners, admins, managers, and support verify them
            here. Expiry dates drive the bell alert.
          </p>
        </div>
      </Panel>

      <Panel
        title="Safety & sobriety checks"
        subtitle="Every pre-trip record with who cleared or blocked the driver"
        action={<Tag tone="neutral">{checks.length} records</Tag>}
      >
        <div className="check-list">
          {recentChecks.map((check) => {
            const driver = drivers.find((item) => item.id === check.driverId);
            const vehicle = vehicles.find((item) => item.id === check.vehicleId);
            return (
              <div className="check-row" key={check.id}>
                <span className={`check-icon ${check.result}`}>
                  {check.result === "cleared" ? <ShieldCheck /> : <CircleAlert />}
                </span>
                <span className="check-copy">
                  <strong>
                    {driver?.name ?? check.driverId} ·{" "}
                    {check.sobriety === "pass" ? "Sobriety pass" : "Sobriety fail"}
                    {check.reading !== undefined ? ` · ${check.reading.toFixed(2)}%` : ""}
                  </strong>{" "}
                  <small>
                    {vehicle?.plate ?? check.vehicleId} · {formatDate(check.date)} {check.time} ·{" "}
                    {check.by}
                  </small>
                  {check.note && <span>{check.note}</span>}
                </span>
                <Tag tone={check.result === "cleared" ? "success" : "danger"}>
                  {check.result === "cleared" ? "Cleared" : "Blocked"}
                </Tag>
              </div>
            );
          })}
        </div>
        <p className="muted-copy">
          Pre-trip checks are recorded from Dispatch. A fail takes the driver offline instantly.
        </p>
      </Panel>

      {canManageDriverDocs && (
        <VerificationApprovalsPanel notify={(_tone, text) => setNotice(text)} />
      )}

      {renewing && (
        <RenewDialog
          document={renewing}
          onClose={(saved) => {
            if (saved) setNotice(`${renewing.kind} renewed and recorded in the audit trail.`);
            setRenewing(null);
          }}
        />
      )}
      {driverDoc && (
        <DriverDocumentDialog
          driverId={driverDoc.driverId}
          driverName={
            drivers.find((driver) => driver.id === driverDoc.driverId)?.name ?? driverDoc.driverId
          }
          {...(driverDoc.document ? { document: driverDoc.document } : {})}
          onClose={(message) => {
            setDriverDoc(null);
            if (message) setNotice(message);
          }}
        />
      )}
      {recharging && (
        <RechargeDialog
          vehicleId={recharging}
          onClose={(done) => {
            if (done) setNotice("Tracker recharged and logged as an EcoCash expense.");
            setRecharging(null);
          }}
        />
      )}
    </DriverShell>
  );
}
