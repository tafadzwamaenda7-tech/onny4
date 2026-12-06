import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  Check,
  CircleAlert,
  CircleSlash,
  ClipboardList,
  KeyRound,
  MessageCircle,
  Minus,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { EvidencePicker } from "@/components/evidence-picker";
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
import { initialsOf, kindLabel, type ChatContact, type ContactKind } from "@/lib/chat-sample";
import { roleLabel, roleScopes, type StaffMember, type StaffRole } from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";

const roleTone: Record<StaffRole, "accent" | "info" | "success" | "warn"> = {
  admin: "accent",
  manager: "accent",
  accounting: "info",
  sales: "success",
  support: "info",
  mechanic: "warn",
};

const accountTone: Record<ContactKind, "accent" | "info" | "success" | "warn" | "neutral"> = {
  driver: "success",
  sales: "info",
  support: "accent",
  workshop: "warn",
  client: "neutral",
  supplier: "neutral",
};

const capabilityMatrix: {
  capability: string;
  owner: boolean;
  admin: boolean;
  manager: boolean;
  accounting: boolean;
  sales: boolean;
  support: boolean;
  mechanic: boolean;
}[] = [
  {
    capability: "Dispatch & assignment",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: false,
    support: false,
    mechanic: false,
  },
  {
    capability: "Drivers & sub-accounts",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: false,
    support: true,
    mechanic: false,
  },
  {
    capability: "Fleet & compliance",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: false,
    support: false,
    mechanic: true,
  },
  {
    capability: "Maintenance & faults",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: false,
    support: false,
    mechanic: true,
  },
  {
    capability: "Record cash hand-ins",
    owner: true,
    admin: true,
    manager: true,
    accounting: true,
    sales: false,
    support: false,
    mechanic: false,
  },
  {
    capability: "Bank & reconcile money",
    owner: true,
    admin: true,
    manager: false,
    accounting: true,
    sales: false,
    support: false,
    mechanic: false,
  },
  {
    capability: "Tier-2 sign-off",
    owner: true,
    admin: true,
    manager: false,
    accounting: false,
    sales: false,
    support: false,
    mechanic: false,
  },
  {
    capability: "Tickets & leave decisions",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: false,
    support: false,
    mechanic: false,
  },
  {
    capability: "Hires & clients",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: true,
    support: false,
    mechanic: false,
  },
  {
    capability: "Support & inbox",
    owner: true,
    admin: true,
    manager: true,
    accounting: false,
    sales: true,
    support: true,
    mechanic: false,
  },
  {
    capability: "Reports",
    owner: true,
    admin: true,
    manager: true,
    accounting: true,
    sales: true,
    support: false,
    mechanic: false,
  },
  {
    capability: "Staff, audit & policy",
    owner: true,
    admin: true,
    manager: false,
    accounting: false,
    sales: false,
    support: false,
    mechanic: false,
  },
];

function AddStaffDialog({ onClose }: { onClose: (saved: boolean) => void }) {
  const { addStaff } = useDriverState();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<StaffRole>("manager");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Invite a staff account</DialogTitle>
        <DialogDescription>
          Staff sign in with their own role. Sub-accounts never see owner-only settings.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError("Add a name for the staff account.");
              return;
            }
            addStaff({
              name: name.trim(),
              phone: phone.trim() || "No phone added",
              role,
              ...(photo ? { photo } : {}),
            });
            onClose(true);
          }}
        >
          <Field label="Name">
            <Input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Phone">
            <Input
              value={phone}
              maxLength={30}
              placeholder="+263 …"
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field label="Role" hint={`Scopes: ${roleScopes[role].join(" · ")}`}>
            <Choice
              label="Staff role"
              value={role}
              onChange={(value) => setRole(value as StaffRole)}
              options={(Object.keys(roleLabel) as StaffRole[]).map((item) => ({
                value: item,
                label: roleLabel[item],
              }))}
            />
          </Field>
          <EvidencePicker
            label="Staff photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Take a photo or upload one from this device."
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <UserPlus />
            Send invitation
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RoleChangeDialog({
  member,
  onClose,
}: {
  member: StaffMember;
  onClose: (message: string) => void;
}) {
  const { setStaffRole } = useDriverState();
  const [role, setRole] = useState<StaffRole>(member.role);
  const [error, setError] = useState("");

  const policy =
    role === "admin"
      ? "Admin mirrors the owner: every cash record, every issue, team and role changes, settings, and Tier-2 signatures."
      : role === "manager"
        ? "Manager runs dispatch and operations. They can record cash and decide tickets and leave, but cannot bank money, change roles, or sign Tier-2."
        : `${roleLabel[role]} sees only its scoped workspace. It cannot change roles or sign Tier-2.`;

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Change {member.name}'s role</DialogTitle>
        <DialogDescription>
          The role takes effect immediately and is written to the audit trail with the old and new
          scopes.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = setStaffRole(member.id, role);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(`${member.name} is now ${roleLabel[role]} · ${roleScopes[role].join(", ")}.`);
          }}
        >
          <Field label="Role" hint={`Scopes: ${roleScopes[role].join(" · ")}`}>
            <Choice
              label={`Role for ${member.name}`}
              value={role}
              onChange={(value) => {
                setRole(value as StaffRole);
                setError("");
              }}
              options={(Object.keys(roleLabel) as StaffRole[]).map((item) => ({
                value: item,
                label: roleLabel[item],
              }))}
            />
          </Field>
          <div className={`role-change-note ${role === "admin" ? "admin" : ""}`}>
            <ShieldCheck />
            <p>{policy}</p>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="dialog-actions">
            <Button type="button" variant="outline" onClick={() => onClose("")}>
              Cancel
            </Button>
            <Button type="submit" disabled={role === member.role}>
              <Check />
              Save role
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddPartnerDialog({ onClose }: { onClose: (saved: string) => void }) {
  const { addPartner } = useDriverState();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"client" | "supplier" | "workshop">("client");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");

  const handle =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "") || "account";

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Create a partner account</DialogTitle>
        <DialogDescription>
          Create a scoped sign-in for a client, supplier, or workshop contact.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError("Add the company or account name.");
              return;
            }
            const partner = addPartner({
              name: name.trim(),
              kind,
              phone: phone.trim() || "No phone added",
              contactNote: note.trim(),
              ...(photo ? { photo } : {}),
            });
            if (!partner) {
              setError("Your role cannot create partner accounts.");
              return;
            }
            onClose(`${partner.name} created · ${partner.handle} · ${partner.ref}`);
          }}
        >
          <Field label="Account name">
            <Input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Account type">
            <Choice
              label="Account type"
              value={kind}
              onChange={(value) => setKind(value as "client" | "supplier" | "workshop")}
              options={[
                { value: "client", label: "Client" },
                { value: "supplier", label: "Supplier" },
                { value: "workshop", label: "Workshop" },
              ]}
            />
          </Field>
          <Field label="Phone" hint="Shown on the account card so you always know the number.">
            <Input
              value={phone}
              maxLength={30}
              placeholder="+263 …"
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field label="Account note" hint="What this account does for the fleet.">
            <Input
              value={note}
              maxLength={80}
              placeholder="Fuel account, tyres & parts, hire client…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Account logo or photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Upload the client, supplier, or workshop logo."
          />
          <div className="account-preview">
            <span className="account-avatar kind-client">
              {photo ? <img src={photo} alt="" /> : initialsOf(name || "New account")}
            </span>
            <span>
              <strong>@{handle}</strong> <small>Reference assigned on save</small>
            </span>
          </div>
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <UserPlus />
            Create account
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type PartnerKind = Exclude<ContactKind, "driver">;

function EditPartnerDialog({
  account,
  onClose,
}: {
  account: ChatContact;
  onClose: (message: string) => void;
}) {
  const { updatePartner } = useDriverState();
  const [name, setName] = useState(account.name);
  const [kind, setKind] = useState<PartnerKind>(
    account.kind === "driver" ? "client" : account.kind,
  );
  const [phone, setPhone] = useState(account.phone === "No phone added" ? "" : account.phone);
  const [note, setNote] = useState(
    account.label.includes(" · ") ? account.label.split(" · ").slice(1).join(" · ") : "",
  );
  const [photo, setPhoto] = useState(account.photo ?? "");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose("")}>
      <DialogContent>
        <DialogTitle>Edit {account.name}</DialogTitle>
        <DialogDescription>
          The handle {account.handle} and reference {account.ref} stay unchanged. Update the label,
          type, and contact details.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError("Add the account name.");
              return;
            }
            const result = updatePartner(account.id, {
              name: name.trim(),
              kind,
              phone: phone.trim(),
              contactNote: note.trim(),
              photo,
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(`${name.trim()} updated · ${account.handle} · ${account.ref}`);
          }}
        >
          <Field label="Account name">
            <Input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Account type">
            <Choice
              label="Account type"
              value={kind}
              onChange={(value) => setKind(value as PartnerKind)}
              options={[
                { value: "client", label: "Client" },
                { value: "supplier", label: "Supplier" },
                { value: "workshop", label: "Workshop" },
                { value: "sales", label: "Sales" },
                { value: "support", label: "Support" },
              ]}
            />
          </Field>
          <Field label="Phone">
            <Input
              value={phone}
              maxLength={30}
              placeholder="+263 …"
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field label="Account note" hint="What this account does for the fleet.">
            <Input
              value={note}
              maxLength={80}
              placeholder="Fuel account, tyres & parts, hire client…"
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <EvidencePicker
            label="Account logo or photo"
            value={photo || undefined}
            onChange={(value) => setPhoto(value)}
            hint="Replace the logo from the camera or this device."
          />
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <Check />
            Save changes
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BlacklistDialog({ onClose }: { onClose: (saved: boolean) => void }) {
  const { addBlacklist } = useDriverState();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(value) => !value && onClose(false)}>
      <DialogContent>
        <DialogTitle>Add a recruitment blacklist record</DialogTitle>
        <DialogDescription>
          Blocks re-recruitment across the fleet and keeps the reason on file.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim() || !reason.trim()) {
              setError("Add the driver’s name and why they are blacklisted.");
              return;
            }
            addBlacklist({
              name: name.trim(),
              phone: phone.trim() || "No phone added",
              reason: reason.trim(),
            });
            onClose(true);
          }}
        >
          <Field label="Driver name">
            <Input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Phone">
            <Input
              value={phone}
              maxLength={30}
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field label="Reason">
            <Input
              value={reason}
              maxLength={160}
              placeholder="Cash shortages, safety, conduct…"
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <Button type="submit" variant="destructive">
            <CircleSlash />
            Blacklist driver
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function formatDay(value: string | undefined) {
  if (!value) return "—";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type PendingRemoval = { kind: "partner" | "staff" | "blacklist"; id: string; label: string };

export function TeamPage() {
  const {
    profile,
    initials,
    staff,
    audit,
    blacklist,
    partners,
    employment,
    drivers,
    vehicles,
    removeStaff,
    removePartner,
    removeBlacklist,
    activeRole,
  } = useDriverState();
  const canManageTeam = can(activeRole, "team.manage");
  const canManagePartners = can(activeRole, "partners.manage");
  const canManageBlacklist = can(activeRole, "blacklist.manage");
  const [staffOpen, setStaffOpen] = useState(false);
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [blacklistOpen, setBlacklistOpen] = useState(false);
  const [editing, setEditing] = useState<ChatContact | null>(null);
  const [roleEditing, setRoleEditing] = useState<StaffMember | null>(null);
  const [pending, setPending] = useState<PendingRemoval | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState<"success" | "warn">("success");

  function confirmRemoval() {
    if (!pending) return;
    if (pending.kind === "partner") {
      removePartner(pending.id);
      setNotice(`${pending.label} removed. Their sign-in and chat thread are gone.`);
      setNoticeTone("success");
    } else if (pending.kind === "staff") {
      const result = removeStaff(pending.id);
      setNotice(result.ok ? `${pending.label} lost access to the fleet workspace.` : result.error);
      setNoticeTone(result.ok ? "success" : "warn");
    } else {
      removeBlacklist(pending.id);
      setNotice(`${pending.label} removed from the blacklist. They can be recruited again.`);
      setNoticeTone("success");
    }
    setPending(null);
  }

  return (
    <DriverShell>
      <OpsHeading
        label="Team & access"
        title="Team"
        description="Manage staff access, partner sign-ins, the recruitment blacklist, and the audit trail."
        action={
          canManageTeam ? (
            <Button onClick={() => setStaffOpen(true)}>
              <UserPlus />
              Invite staff
            </Button>
          ) : (
            <Tag tone="neutral">Read only</Tag>
          )
        }
      />

      {notice && (
        <Notice tone={noticeTone}>
          {noticeTone === "warn" ? <CircleAlert /> : <Check />}
          {notice}
        </Notice>
      )}

      <div className="metric-grid">
        <Metric
          label="Team accounts"
          value={String(staff.length + 1)}
          caption={`1 owner · ${new Set(staff.map((member) => member.role)).size} staff roles`}
          icon={<UsersRound />}
        />
        <Metric
          label="Active today"
          value={String(staff.filter((member) => member.lastActive.startsWith("Today")).length + 1)}
          caption="Owner and staff sign-ins"
          tone="success"
          icon={<BadgeCheck />}
        />
        <Metric
          label="Audit records"
          value={String(audit.length)}
          caption="Every action keeps a proof line"
          icon={<ClipboardList />}
        />
        <Metric
          label="Blacklisted"
          value={String(blacklist.length)}
          caption="Do not recruit"
          tone={blacklist.length ? "danger" : "success"}
          icon={<CircleSlash />}
        />
      </div>

      <div className="role-policy-grid">
        <article className="role-policy-card owner">
          <span className="role-policy-mark">
            <ShieldCheck />
          </span>
          <div>
            <strong>Owner</strong>
            <p>Final control. Sees every hand-in and issue, assigns any role, and signs Tier-2.</p>
          </div>
          <Tag tone="accent">Full access</Tag>
        </article>
        <article className="role-policy-card admin">
          <span className="role-policy-mark">
            <KeyRound />
          </span>
          <div>
            <strong>Admin</strong>
            <p>
              Owner-level access. Sees every hand-in and issue, manages team and settings, and signs
              Tier-2.
            </p>
          </div>
          <Tag tone="accent">Owner-level</Tag>
        </article>
        <article className="role-policy-card manager">
          <span className="role-policy-mark">
            <UsersRound />
          </span>
          <div>
            <strong>Manager</strong>
            <p>
              Runs dispatch and operations. Records cash and decides tickets and leave, but cannot
              bank money or change roles.
            </p>
          </div>
          <Tag tone="info">Operations</Tag>
        </article>
      </div>

      <div className="role-grid">
        <article className="role-card owner">
          <div className="role-head">
            <span className="avatar">
              {profile.photo ? <img src={profile.photo} alt="" /> : initials}
            </span>
            <span>
              <strong>{profile.name}</strong> <small>OWN-8801 · Fleet owner</small>
            </span>
            <Tag tone="accent">Owner</Tag>
          </div>
          <div className="scope-chips">
            {["Everything", "Money", "Staff", "Audit"].map((scope) => (
              <span key={scope}>{scope}</span>
            ))}
          </div>
          <p className="role-note">
            Full control of the fleet, company account, and staff permissions.
          </p>
        </article>

        {staff.map((member) => (
          <article className="role-card" key={member.id}>
            <div className="role-head">
              <span className="avatar">
                {member.photo ? (
                  <img src={member.photo} alt={`${member.name} photo`} />
                ) : (
                  member.name
                    .split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                )}
              </span>
              <span>
                <strong>{member.name}</strong>{" "}
                <small>
                  {member.id} · {member.lastActive}
                </small>
              </span>
              <Tag tone={roleTone[member.role]}>{roleLabel[member.role]}</Tag>
            </div>
            <div className="scope-chips">
              {member.scopes.map((scope) => (
                <span key={scope}>{scope}</span>
              ))}
            </div>
            <p className="role-note">
              {member.status === "active"
                ? `${member.phone} · scoped to ${roleLabel[member.role].toLowerCase()} work.`
                : "Invitation sent · access unlocks when they sign in."}
            </p>
            <div className="panel-actions">
              {canManageTeam && (
                <>
                  <Button size="sm" variant="outline" onClick={() => setRoleEditing(member)}>
                    <Pencil />
                    Change role
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPending({ kind: "staff", id: member.id, label: member.name })}
                  >
                    <Trash2 />
                    Remove access
                  </Button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>

      <div className="panel-note">
        <ShieldCheck />
        <p>
          Scope chips show the workspaces each account can open. The owner scope is fixed; staff
          roles and partner access are managed here.
        </p>
      </div>

      <Panel
        title="Account directory"
        subtitle="Client, supplier, workshop, sales, and support contacts with messaging and account controls"
        action={
          <div className="panel-actions">
            <Tag tone="neutral">{partners.length} partner logins</Tag>
            {canManagePartners && (
              <Button size="sm" variant="outline" onClick={() => setPartnerOpen(true)}>
                <Plus />
                Add account
              </Button>
            )}
          </div>
        }
      >
        <div className="account-grid">
          {partners.map((account) => (
            <article className="account-card" key={account.id}>
              <div className="account-top">
                <span className={`account-avatar kind-${account.kind}`}>
                  {account.photo ? (
                    <img src={account.photo} alt={`${account.name} logo`} />
                  ) : (
                    initialsOf(account.name)
                  )}
                  <span className={`presence ${account.online ? "on" : ""}`} />
                </span>
                <span className="account-copy">
                  <strong>{account.name}</strong> <small>{account.label}</small>
                </span>
                <Tag tone={accountTone[account.kind]}>{kindLabel[account.kind]}</Tag>
              </div>
              <div className="account-ids">
                <span>{account.handle}</span>
                <span>{account.ref}</span>
              </div>
              <p className="account-intro">{account.intro}</p>
              <div className="account-actions">
                <Button size="sm" variant="outline" asChild>
                  <Link to="/chat/$contactId" params={{ contactId: account.id }}>
                    <MessageCircle />
                    Message
                  </Link>
                </Button>
                <Button size="sm" variant="ghost" asChild>
                  <a href={`tel:${account.phone.replace(/[^\d+]/g, "")}`}>
                    <Phone />
                    Call
                  </a>
                </Button>
                {canManagePartners && (
                  <>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="account-tool"
                      title="Edit account"
                      aria-label={`Edit ${account.name}`}
                      onClick={() => setEditing(account)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="account-tool"
                      title="Remove account"
                      aria-label={`Remove ${account.name}`}
                      onClick={() =>
                        setPending({ kind: "partner", id: account.id, label: account.name })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </>
                )}
              </div>
            </article>
          ))}
          {!partners.length && (
            <div className="empty-state compact">
              <UsersRound />
              <h3>No partner accounts</h3>
              <p>Add a client, supplier, or workshop sign-in when they need access to messages.</p>
              {canManagePartners && (
                <Button size="sm" onClick={() => setPartnerOpen(true)}>
                  <Plus />
                  Add account
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="panel-note">
          <UsersRound />
          <p>
            Partner accounts never see fleet data. They only see their own thread, jobs, and
            invoices.
          </p>
        </div>
      </Panel>

      <div className="ops-grid two wide-left">
        <Panel
          title="Permissions"
          subtitle="What each company role can see and change"
          action={<Tag tone="neutral">Owner controlled</Tag>}
        >
          <div className="permission-table">
            <div className="permission-head">
              <span>Capability</span>
              <span>Owner</span>
              <span>Admin</span>
              <span>Manager</span>
              <span>Accounting</span>
              <span>Sales</span>
              <span>Support</span>
              <span>Mechanic</span>
            </div>
            {capabilityMatrix.map((row) => (
              <div className="permission-row" key={row.capability}>
                <span>{row.capability}</span>
                {(
                  [
                    "owner",
                    "admin",
                    "manager",
                    "accounting",
                    "sales",
                    "support",
                    "mechanic",
                  ] as const
                ).map((role) => {
                  const allowed = row[role];
                  return (
                    <span key={role}>
                      <Tag tone={allowed ? "success" : "neutral"}>
                        {allowed ? "Allow" : "Block"}
                      </Tag>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="panel-note">
            <KeyRound />
            <p>
              <Check aria-hidden="true" /> Allow means the role can open and change the capability.{" "}
              <Minus aria-hidden="true" /> Block means the screen is hidden or read-only. Admin
              mirrors Owner. Manager can record cash but cannot bank it or sign Tier-2; only Owner
              and Admin sign the corporate tier.
            </p>
          </div>
        </Panel>

        <Panel
          title="Recruitment blacklist"
          subtitle="Drivers who must not be recruited again"
          action={
            canManageBlacklist ? (
              <Button size="sm" variant="outline" onClick={() => setBlacklistOpen(true)}>
                <Plus />
                Add
              </Button>
            ) : undefined
          }
        >
          <div className="blacklist-list">
            {blacklist.map((entry) => (
              <div className="blacklist-row" key={entry.id}>
                <span className="blacklist-mark">
                  <CircleSlash />
                </span>
                <span>
                  <strong>Block re-recruitment · {entry.name}</strong>{" "}
                  <small>
                    Owner: {entry.addedBy} · {entry.phone} · {entry.reason}
                  </small>
                  <span>
                    Added {entry.addedOn} · {entry.incidents} incident
                    {entry.incidents === 1 ? "" : "s"}
                  </span>
                </span>
                <Tag tone="danger">{entry.status}</Tag>
                {canManageBlacklist && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="row-remove"
                    title="Remove from blacklist"
                    aria-label={`Remove ${entry.name} from the blacklist`}
                    onClick={() =>
                      setPending({ kind: "blacklist", id: entry.id, label: entry.name })
                    }
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            ))}
            {!blacklist.length && (
              <div className="empty-state compact">
                <CircleSlash />
                <h3>No blacklist records</h3>
                <p>
                  Blocked drivers will appear here with the reason and the owner who added them.
                </p>
                {canManageBlacklist && (
                  <Button size="sm" onClick={() => setBlacklistOpen(true)}>
                    <Plus />
                    Add record
                  </Button>
                )}
              </div>
            )}
          </div>
          <p className="muted-copy">
            Blacklist records are checked before a new driver sub-account is created.
          </p>
        </Panel>
      </div>

      <Panel
        title="Driver employment & departures"
        subtitle="Start date, last day, reason for leaving, every vehicle stint, and warnings per driver"
        action={
          <Tag tone="neutral">
            {employment.filter((record) => record.status !== "left").length} current ·{" "}
            {employment.filter((record) => record.status === "left").length} former
          </Tag>
        }
      >
        <div className="employment-list">
          {employment.map((record) => {
            const live = drivers.find((driver) => driver.id === record.driverId);
            const name = live?.name ?? record.name ?? record.driverId;
            const left = record.status === "left";
            const lastStint = record.vehicles.at(-1);
            const plate =
              vehicles.find((vehicle) => vehicle.id === lastStint?.vehicleId)?.plate ??
              lastStint?.vehicleId ??
              "No vehicle";
            const blacklisted = blacklist.some(
              (entry) => entry.name.toLowerCase() === name.toLowerCase(),
            );
            return (
              <div className={`employment-record ${left ? "left" : ""}`} key={record.driverId}>
                <span className="avatar">{initialsOf(name)}</span>
                <span className="employment-copy">
                  <strong>
                    {name}
                    {blacklisted && <Tag tone="danger">Blacklisted</Tag>}
                  </strong>{" "}
                  <small>
                    {record.driverId} · started {formatDay(record.startedOn)}
                    {left
                      ? ` · left ${formatDay(record.endedOn)}`
                      : record.status === "probation"
                        ? " · probation"
                        : " · current"}
                  </small>{" "}
                  <small>
                    {plate} · {record.vehicles.length} stint
                    {record.vehicles.length === 1 ? "" : "s"} · {record.warnings.length} warning
                    {record.warnings.length === 1 ? "" : "s"}
                  </small>
                  {record.leftReason && (
                    <span className="employment-reason">{record.leftReason}</span>
                  )}
                </span>
                <Tag tone={left ? "neutral" : "success"}>
                  {left ? "Left" : record.status === "probation" ? "Probation" : "Active"}
                </Tag>
              </div>
            );
          })}
          {!employment.length && (
            <div className="empty-state compact">
              <UsersRound />
              <h3>No employment records</h3>
              <p>Driver start dates, vehicle stints, and departures will appear here.</p>
            </div>
          )}
        </div>
        <div className="panel-note">
          <ShieldCheck />
          <p>
            Departures close the sub-account and unlink the vehicle while keeping the record.
            Blacklisted names are matched here before recruitment.
          </p>
        </div>
      </Panel>

      <Panel
        title="Audit trail"
        subtitle="Proof of every recorded action, newest first"
        action={<Tag tone="neutral">{audit.length} entries</Tag>}
      >
        <div className="audit-table">
          {audit.map((entry) => (
            <div className="audit-row" key={entry.id}>
              <span className="audit-time">{entry.at}</span>
              <span className="audit-actor">
                <strong>Actor: {entry.actor}</strong> <small>{entry.role}</small>
              </span>
              <span className="audit-action">
                <strong>{entry.action}</strong> <small>Target: {entry.target}</small>
              </span>
              <span className="audit-proof">Proof: {entry.proof}</span>
            </div>
          ))}
          {!audit.length && (
            <div className="empty-state compact">
              <ClipboardList />
              <h3>No audit entries</h3>
              <p>Recorded team and access changes will appear here with actor and proof.</p>
            </div>
          )}
        </div>
        <div className="panel-note">
          <ShieldCheck />
          <p>Proof lines are sample references for this session.</p>
        </div>
      </Panel>

      {staffOpen && (
        <AddStaffDialog
          onClose={(saved) => {
            setStaffOpen(false);
            if (saved) {
              setNotice("Staff invitation created with a scoped role.");
              setNoticeTone("success");
            }
          }}
        />
      )}
      {roleEditing && (
        <RoleChangeDialog
          member={roleEditing}
          onClose={(message) => {
            setRoleEditing(null);
            if (message) {
              setNotice(message);
              setNoticeTone("success");
            }
          }}
        />
      )}
      {partnerOpen && (
        <AddPartnerDialog
          onClose={(message) => {
            setPartnerOpen(false);
            if (message) {
              setNotice(message);
              setNoticeTone("success");
            }
          }}
        />
      )}
      {blacklistOpen && (
        <BlacklistDialog
          onClose={(saved) => {
            setBlacklistOpen(false);
            if (saved) {
              setNotice("Driver added to the recruitment blacklist.");
              setNoticeTone("success");
            }
          }}
        />
      )}
      {editing && (
        <EditPartnerDialog
          account={editing}
          onClose={(message) => {
            setEditing(null);
            if (message) {
              setNotice(message);
              setNoticeTone("success");
            }
          }}
        />
      )}
      {pending && (
        <ConfirmDialog
          title={
            pending.kind === "partner"
              ? `Remove ${pending.label}?`
              : pending.kind === "staff"
                ? `Remove ${pending.label}'s access?`
                : `Clear ${pending.label} from the blacklist?`
          }
          description={
            pending.kind === "partner"
              ? "Their sign-in, account card, and chat thread are removed. Fleet data is untouched."
              : pending.kind === "staff"
                ? "They lose their scoped workspace immediately. The removal is written to the audit trail."
                : "The record and its reason are deleted. They can be recruited again after this."
          }
          confirmLabel={
            pending.kind === "partner"
              ? "Remove account"
              : pending.kind === "staff"
                ? "Remove access"
                : "Clear record"
          }
          onConfirm={confirmRemoval}
          onClose={() => setPending(null)}
        />
      )}
    </DriverShell>
  );
}
