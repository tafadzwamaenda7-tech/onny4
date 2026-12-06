import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BellRing,
  Building2,
  Check,
  CircleAlert,
  Clock3,
  KeyRound,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { Choice, Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { can } from "@/lib/permissions";
import { DEMO_AS_OF_LABEL, SAMPLE_DATE_LABEL } from "@/lib/fleet-sample";

const timezones = [
  "Africa/Harare",
  "Africa/Johannesburg",
  "Africa/Lusaka",
  "Africa/Maputo",
  "Africa/Blantyre",
  "UTC",
] as const;

const alertRows: {
  key: "compliance" | "cash" | "tickets";
  title: string;
  detail: string;
}[] = [
  {
    key: "compliance",
    title: "Compliance expiry",
    detail: "Bell alerts when a fitness certificate, licence, route permit, or insurance expires.",
  },
  {
    key: "cash",
    title: "Cash to bank",
    detail: "Bell alerts for cash handed in by drivers that is not banked yet.",
  },
  {
    key: "tickets",
    title: "Ticket approvals",
    detail:
      "Bell alerts when a driver posts a police ticket waiting for owner or manager approval.",
  },
];

export function SettingsPage() {
  const { profile, settings, updateSettings, activeRole, staff, resetDemoData } = useDriverState();
  const allowed = can(activeRole, "settings.manage");
  const [registration, setRegistration] = useState(settings.registration);
  const [vatNumber, setVatNumber] = useState(settings.vatNumber);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [address, setAddress] = useState(settings.address);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [tier2Threshold, setTier2Threshold] = useState(String(settings.approvals.tier2Threshold));
  const [signatureRequired, setSignatureRequired] = useState(settings.approvals.signatureRequired);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetOpen, setResetOpen] = useState(false);

  const dirty =
    registration !== settings.registration ||
    vatNumber !== settings.vatNumber ||
    phone !== settings.phone ||
    email !== settings.email ||
    address !== settings.address ||
    timezone !== settings.timezone;

  const policyDirty =
    Number(tier2Threshold) !== settings.approvals.tier2Threshold ||
    signatureRequired !== settings.approvals.signatureRequired;

  function saveDetails() {
    if (!registration.trim()) {
      setError("Add the company registration number.");
      return;
    }
    const result = updateSettings({
      registration: registration.trim(),
      vatNumber: vatNumber.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      timezone,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setNotice("Company details saved to the fleet profile and audit trail.");
  }

  function toggleAlert(key: "compliance" | "cash" | "tickets", value: boolean) {
    const result = updateSettings({ alerts: { ...settings.alerts, [key]: value } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setNotice(
      `${alertRows.find((row) => row.key === key)?.title} alerts ${value ? "on" : "off"} for every owner, admin, and manager sign-in.`,
    );
  }

  function saveApprovalPolicy() {
    const threshold = Number(tier2Threshold);
    if (!Number.isFinite(threshold) || threshold < 0) {
      setError("Enter a threshold of 0 or more. Zero means every hand-in is signed.");
      return;
    }
    const result = updateSettings({
      approvals: { tier2Threshold: threshold, signatureRequired },
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError("");
    setNotice(
      signatureRequired
        ? `Approval policy saved. Hand-ins of $${threshold} or more now need an owner or admin Tier-2 signature.`
        : "Approval policy saved. Every hand-in can now bank on the first count.",
    );
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Company"
        title="Settings"
        description="Company details used on invoices and receipts, plus the events that raise bell alerts."
        action={
          <Tag tone={allowed ? "accent" : "neutral"}>
            {allowed ? "Owner & admin" : "Read-only role"}
          </Tag>
        }
      />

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

      <div className="ops-grid two wide-left">
        <Panel
          title="Company details"
          subtitle="Registration, tax, and contact details used on invoices and receipts"
          action={<Tag tone="neutral">{profile.fleet}</Tag>}
        >
          <form
            className="ops-form"
            onSubmit={(event) => {
              event.preventDefault();
              saveDetails();
            }}
          >
            <Field label="Trading name" hint="Managed on your fleet profile — change it there.">
              <Input value={profile.name} readOnly disabled />
            </Field>
            <Field label="Company registration" hint="Required. Printed on invoices and receipts.">
              <Input
                value={registration}
                maxLength={40}
                disabled={!allowed}
                onChange={(event) => setRegistration(event.target.value)}
              />
            </Field>
            <Field label="VAT number" hint="Leave blank if the company is not VAT registered.">
              <Input
                value={vatNumber}
                maxLength={40}
                placeholder="VAT-…"
                disabled={!allowed}
                onChange={(event) => setVatNumber(event.target.value)}
              />
            </Field>
            <Field label="Dispatch phone">
              <Input
                value={phone}
                maxLength={30}
                disabled={!allowed}
                onChange={(event) => setPhone(event.target.value)}
              />
            </Field>
            <Field label="Dispatch email">
              <Input
                value={email}
                maxLength={80}
                type="email"
                disabled={!allowed}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Field label="Business address" hint="Printed on cash receipts.">
              <Input
                value={address}
                maxLength={120}
                disabled={!allowed}
                onChange={(event) => setAddress(event.target.value)}
              />
            </Field>
            <Field label="Timezone" hint="Every audit timestamp and cut-off uses this clock.">
              <Choice
                label="Timezone"
                value={timezone}
                onChange={setTimezone}
                options={timezones.map((zone) => ({ value: zone, label: zone }))}
              />
            </Field>
            <Button type="submit" disabled={!allowed || !dirty}>
              <Save />
              {dirty ? "Save company details" : "Saved"}
            </Button>
          </form>
        </Panel>

        <div className="panel-stack">
          <Panel
            title="Alert rules"
            subtitle="Choose which fleet events raise a bell alert for this account"
            action={<BellRing />}
          >
            <div className="settings-toggle-list">
              {alertRows.map((row) => (
                <div className="settings-toggle-row" key={row.key}>
                  <span>
                    <strong>{row.title}</strong> <small>{row.detail}</small>
                  </span>
                  <Switch
                    aria-label={`${row.title} alerts`}
                    checked={settings.alerts[row.key]}
                    disabled={!allowed}
                    onCheckedChange={(value) => toggleAlert(row.key, value)}
                  />
                </div>
              ))}
            </div>
            <div className="panel-note">
              <BellRing />
              <p>
                Turning an alert off changes the bell only. It never hides the underlying record —
                compliance, cash, and tickets stay on their own pages.
              </p>
            </div>
          </Panel>

          <Panel
            title="Approval policy"
            subtitle="Corporate Tier-2: money above a threshold needs a signed second approval"
            action={<ShieldCheck />}
          >
            <div className="settings-toggle-list">
              <div className="settings-toggle-row">
                <span>
                  <strong>Tier-2 threshold · USD</strong>{" "}
                  <small>
                    Hand-ins at or above this amount wait for an owner or admin signature. Set 0 to
                    require a signature on every hand-in.
                  </small>
                </span>
                <Input
                  className="policy-threshold"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  aria-label="Tier-2 threshold in US dollars"
                  value={tier2Threshold}
                  disabled={!allowed}
                  onChange={(event) => setTier2Threshold(event.target.value)}
                />
              </div>
              <div className="settings-toggle-row">
                <span>
                  <strong>Require a signature</strong>{" "}
                  <small>
                    When off, the first counting decision banks the cash. Owner and admin accounts
                    accept signatures; manager and accounting accounts cannot.
                  </small>
                </span>
                <Switch
                  aria-label="Require Tier-2 signature"
                  checked={signatureRequired}
                  disabled={!allowed}
                  onCheckedChange={setSignatureRequired}
                />
              </div>
            </div>
            <div className="panel-note">
              <ShieldCheck />
              <p>
                The signature must match the signed-in owner or admin name. Every count and
                signature is written to the audit trail with the actor and proof line.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!allowed || !policyDirty}
              onClick={saveApprovalPolicy}
            >
              <Save />
              Save approval policy
            </Button>
          </Panel>

          <Panel title="Workspace" subtitle="Accounts and permissions">
            <div className="record-list">
              <div className="record-row">
                <span>
                  <strong>Active role</strong> <small>{profile.fleet}</small>
                </span>
                <Tag tone="accent">{activeRole}</Tag>
              </div>
              <div className="record-row">
                <span>
                  <strong>Staff accounts</strong>{" "}
                  <small>{staff.length} staff logins with scoped roles</small>
                </span>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/team">
                    <KeyRound />
                    Manage access
                  </Link>
                </Button>
              </div>
              <div className="record-row">
                <span>
                  <strong>Company profile</strong>{" "}
                  <small>Name, fleet label, city, and profile photo</small>
                </span>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/profile">
                    <Building2 />
                    Open profile
                  </Link>
                </Button>
              </div>
            </div>
          </Panel>

          <Panel title="Data" subtitle="Sample clock and audit record">
            <div className="record-list">
              <div className="record-row">
                <span>
                  <strong>Sample data</strong>{" "}
                  <small>{DEMO_AS_OF_LABEL} · local fleet records, no live accounts</small>
                </span>
                <Tag tone="info">Demo</Tag>
              </div>
              <div className="record-row">
                <span>
                  <strong>Clock</strong> <small>{SAMPLE_DATE_LABEL}</small>
                </span>
                <Clock3 aria-hidden="true" />
              </div>
              <div className="record-row">
                <span>
                  <strong>Audit trail</strong>{" "}
                  <small>Settings changes are written with actor, role, and proof</small>
                </span>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/team">
                    <ShieldCheck />
                    View audit
                  </Link>
                </Button>
              </div>
              <div className="record-row">
                <span>
                  <strong>Saved on this device</strong>{" "}
                  <small>Demo changes survive a refresh in this browser</small>
                </span>
                <Tag tone="success">Local</Tag>
              </div>
              <div className="record-row">
                <span>
                  <strong>Reset workspace</strong>{" "}
                  <small>Restore the original sample records and owner role</small>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!allowed}
                  onClick={() => setResetOpen(true)}
                >
                  <RotateCcw />
                  Reset sample data
                </Button>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogTitle>Reset sample data?</DialogTitle>
          <DialogDescription>
            This clears every change saved in this browser and restores the original sample records,
            staff roles, and owner sign-in. It cannot be undone.
          </DialogDescription>
          <div className="dialog-actions">
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetDemoData();
                window.location.reload();
              }}
            >
              <RotateCcw />
              Reset workspace
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DriverShell>
  );
}
