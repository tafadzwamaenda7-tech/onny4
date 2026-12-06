import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CarFront,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  FileBarChart,
  Headset,
  Home,
  Landmark,
  LifeBuoy,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Navigation,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  UserRound,
  UsersRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDriverState } from "@/components/driver-state";
import { Tag } from "@/components/ops-ui";
import { can } from "@/lib/permissions";
import { awaitingTier2 } from "@/lib/approvals";
import { bastiReply, type Driver, type OwnerProfile } from "@/lib/driver-sample";
import { roadReportLabels } from "@/lib/road-assistant";
import {
  cashTotals,
  complianceAlerts,
  expiryLabel,
  expiryTone,
  money,
  serviceState,
} from "@/lib/fleet-sample";
import {
  accountRoleLabel,
  accountRoleScopes,
  type AccountRole,
  type StaffMember,
} from "@/lib/fleet-sample";

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function accountInitials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?"
  );
}

type ActiveAccount = {
  name: string;
  initials: string;
  photo?: string;
  roleLabel: string;
  accountId: string;
};

/** Each role is a separate sub-account with its own identity, not just a label. */
function activeAccountFor({
  role,
  profile,
  staff,
  driver,
}: {
  role: AccountRole;
  profile: OwnerProfile;
  staff: StaffMember[];
  driver: Driver | undefined;
}): ActiveAccount {
  if (role === "owner" || role === "admin") {
    return {
      name: profile.name,
      initials: accountInitials(profile.name),
      ...(profile.photo ? { photo: profile.photo } : {}),
      roleLabel: accountRoleLabel[role],
      accountId: role === "owner" ? "OWN-8801" : "ADM-8802",
    };
  }
  if (role === "driver") {
    const name = driver?.name ?? "Driver";
    return {
      name,
      initials: accountInitials(name),
      ...(driver?.photo ? { photo: driver.photo } : {}),
      roleLabel: accountRoleLabel[role],
      accountId: driver?.id ?? "DRV",
    };
  }
  const member = staff.find((staffMember) => staffMember.role === role);
  const name = member?.name ?? accountRoleLabel[role];
  return {
    name,
    initials: accountInitials(name),
    ...(member?.photo ? { photo: member.photo } : {}),
    roleLabel: accountRoleLabel[role],
    accountId: member?.id ?? "STF",
  };
}

type AppRoute =
  | "/"
  | "/dispatch"
  | "/fleet"
  | "/drivers"
  | "/approvals"
  | "/compliance"
  | "/money"
  | "/team"
  | "/chat"
  | "/profile"
  | "/sales"
  | "/sales/clients"
  | "/support"
  | "/support/drivers"
  | "/support/tickets"
  | "/workshop"
  | "/accounting"
  | "/settings"
  | "/shifts"
  | "/reports"
  | "/driver"
  | "/driver/jobs"
  | "/driver/roads"
  | "/driver/shifts"
  | "/driver/earnings"
  | "/driver/vehicle"
  | "/driver/profile";

type NavItem = { to: AppRoute; label: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

const operations: NavGroup = {
  label: "Operations",
  items: [
    { to: "/", label: "Overview", icon: Home },
    { to: "/dispatch", label: "Dispatch", icon: Navigation },
    { to: "/approvals", label: "Approvals", icon: ClipboardCheck },
    { to: "/fleet", label: "Fleet", icon: CarFront },
    { to: "/drivers", label: "Drivers", icon: UsersRound },
    { to: "/compliance", label: "Compliance", icon: ShieldCheck },
    { to: "/shifts", label: "Roster", icon: CalendarClock },
    { to: "/reports", label: "Reports", icon: FileBarChart },
  ],
};

const inbox: NavItem = { to: "/chat", label: "Inbox", icon: MessageCircle };

const roleGroups: Record<AccountRole, NavGroup[]> = {
  owner: [
    operations,
    {
      label: "Company",
      items: [
        { to: "/money", label: "Money", icon: Wallet },
        { to: "/team", label: "Team", icon: UsersRound },
        { to: "/settings", label: "Settings", icon: SlidersHorizontal },
        { to: "/support/tickets", label: "Support tickets", icon: LifeBuoy },
        inbox,
      ],
    },
    {
      label: "Account apps",
      items: [{ to: "/driver", label: "Driver app", icon: Smartphone }],
    },
  ],
  admin: [
    {
      label: "Administration",
      items: [
        { to: "/", label: "Overview", icon: Home },
        { to: "/approvals", label: "Approvals", icon: ClipboardCheck },
        { to: "/team", label: "Team & access", icon: UsersRound },
        { to: "/money", label: "Money", icon: Wallet },
        { to: "/reports", label: "Reports", icon: FileBarChart },
        { to: "/settings", label: "Settings", icon: SlidersHorizontal },
      ],
    },
    {
      label: "Operations",
      items: [
        { to: "/dispatch", label: "Dispatch", icon: Send },
        { to: "/fleet", label: "Fleet", icon: CarFront },
        { to: "/drivers", label: "Drivers", icon: UsersRound },
        { to: "/compliance", label: "Compliance", icon: ShieldCheck },
        { to: "/shifts", label: "Roster", icon: CalendarClock },
      ],
    },
    {
      label: "Company",
      items: [{ to: "/support/tickets", label: "Support tickets", icon: LifeBuoy }, inbox],
    },
    {
      label: "Account apps",
      items: [{ to: "/driver", label: "Driver app", icon: Smartphone }],
    },
  ],
  manager: [
    operations,
    {
      label: "Company",
      items: [
        { to: "/money", label: "Money", icon: Wallet },
        { to: "/support/tickets", label: "Support tickets", icon: LifeBuoy },
        inbox,
      ],
    },
  ],
  accounting: [
    {
      label: "Accounting",
      items: [
        { to: "/accounting", label: "Banking desk", icon: Landmark },
        { to: "/approvals", label: "Approvals", icon: ClipboardCheck },
        { to: "/money", label: "Money", icon: Wallet },
        { to: "/reports", label: "Reports", icon: FileBarChart },
      ],
    },
    { label: "Company", items: [inbox] },
  ],
  sales: [
    {
      label: "Sales",
      items: [
        { to: "/sales", label: "Hire pipeline", icon: Briefcase },
        { to: "/sales/clients", label: "Clients", icon: Building2 },
        { to: "/reports", label: "Reports", icon: FileBarChart },
      ],
    },
    { label: "Company", items: [inbox] },
  ],
  support: [
    {
      label: "Support",
      items: [
        { to: "/support", label: "Support desk", icon: Headset },
        { to: "/support/tickets", label: "Tickets", icon: LifeBuoy },
        { to: "/support/drivers", label: "Driver roster", icon: UsersRound },
        { to: "/shifts", label: "Roster & safety", icon: CalendarClock },
      ],
    },
    { label: "Company", items: [inbox] },
  ],
  mechanic: [
    {
      label: "Workshop",
      items: [
        { to: "/workshop", label: "Service bay", icon: Wrench },
        { to: "/fleet", label: "Fleet", icon: CarFront },
        { to: "/compliance", label: "Compliance", icon: ShieldCheck },
      ],
    },
    { label: "Company", items: [inbox] },
  ],
  driver: [
    {
      label: "My work",
      items: [
        { to: "/driver", label: "My day", icon: Home },
        { to: "/driver/roads", label: "Roads & parking", icon: MapPin },
        { to: "/driver/jobs", label: "Jobs", icon: Navigation },
        { to: "/driver/shifts", label: "Shifts & safety", icon: CalendarClock },
        { to: "/driver/earnings", label: "Earnings", icon: Wallet },
      ],
    },
    {
      label: "Vehicle",
      items: [
        { to: "/driver/vehicle", label: "My vehicle", icon: CarFront },
        { to: "/driver/profile", label: "My profile", icon: UserRound },
      ],
    },
    { label: "Account", items: [inbox] },
  ],
};

const roleRoutes: Record<AccountRole, AppRoute[]> = Object.fromEntries(
  (Object.keys(roleGroups) as AccountRole[]).map((role) => [
    role,
    roleGroups[role].flatMap((group) => group.items.map((item) => item.to)),
  ]),
) as Record<AccountRole, AppRoute[]>;

const allNavigation: NavItem[] = Object.values(roleGroups)
  .flatMap((groups) => groups.flatMap((group) => group.items))
  .filter(
    (item, index, items) => items.findIndex((candidate) => candidate.to === item.to) === index,
  );

function matchNav(pathname: string, groups?: NavGroup[]): NavItem | undefined {
  const source = groups ? groups.flatMap((group) => group.items) : allNavigation;
  return [...source]
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
}

/** A role may open a nav route and any of its detail routes. Root is never a wildcard. */
function roleAllowsRoute(role: AccountRole, pathname: string) {
  return roleRoutes[role].some((route) => {
    if (route === pathname) return true;
    if (route === "/") return false;
    return pathname.startsWith(`${route}/`);
  });
}

type DockTab = { to: AppRoute; label: string; icon: LucideIcon };

type ShellAlert = {
  id: string;
  title: string;
  detail: string;
  to: AppRoute;
  tone: "danger" | "warn" | "info";
};

const roleDock: Record<AccountRole, DockTab[]> = {
  owner: [
    { to: "/", label: "Home", icon: Home },
    { to: "/dispatch", label: "Drive", icon: Navigation },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
    { to: "/drivers", label: "Drivers", icon: UsersRound },
  ],
  admin: [
    { to: "/", label: "Home", icon: Home },
    { to: "/approvals", label: "Approvals", icon: ClipboardCheck },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
    { to: "/team", label: "Team", icon: UsersRound },
  ],
  manager: [
    { to: "/", label: "Home", icon: Home },
    { to: "/dispatch", label: "Drive", icon: Navigation },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
    { to: "/drivers", label: "Drivers", icon: UsersRound },
  ],
  accounting: [
    { to: "/accounting", label: "Banking", icon: Landmark },
    { to: "/money", label: "Money", icon: Wallet },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
  ],
  sales: [
    { to: "/sales", label: "Pipeline", icon: Briefcase },
    { to: "/sales/clients", label: "Clients", icon: Building2 },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
  ],
  support: [
    { to: "/support", label: "Desk", icon: Headset },
    { to: "/support/tickets", label: "Tickets", icon: LifeBuoy },
    { to: "/support/drivers", label: "Drivers", icon: UsersRound },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
  ],
  mechanic: [
    { to: "/workshop", label: "Workshop", icon: Wrench },
    { to: "/fleet", label: "Fleet", icon: CarFront },
    { to: "/chat", label: "Inbox", icon: MessageCircle },
  ],
  driver: [
    { to: "/driver", label: "My day", icon: Home },
    { to: "/driver/roads", label: "Roads", icon: MapPin },
    { to: "/driver/jobs", label: "Jobs", icon: Navigation },
    { to: "/driver/earnings", label: "Earnings", icon: Wallet },
  ],
};

export function DriverShell({ children }: { children: ReactNode }) {
  const {
    profile,
    drivers,
    staff,
    vehicles,
    documents,
    cashRecords,
    faults,
    hires,
    arrests,
    unread,
    activeRole,
    actingDriverId,
    switchRole,
    settings,
    driverDocuments,
    rosterShifts,
    leaveRequests,
    incidents,
    sosAlerts,
    roadReports,
    supportTickets,
  } = useDriverState();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // The driver app is its own sub-account surface. Opening it from the fleet
  // console should show the driver navigation and driver identity, never the
  // owner's rail. Only roles whose workspace includes the driver app can open
  // it; everyone else gets the normal role gate.
  const driverAppPath = pathname === "/driver" || pathname.startsWith("/driver/");
  const isDriverApp = driverAppPath && roleRoutes[activeRole].includes("/driver");
  const effectiveRole: AccountRole = isDriverApp ? "driver" : activeRole;
  const groups = roleGroups[effectiveRole];
  const dockTabs = roleDock[effectiveRole];
  const activeNav = matchNav(pathname, groups);
  const globalNav = matchNav(pathname);
  const profileRoute: AppRoute = effectiveRole === "driver" ? "/driver/profile" : "/profile";
  const current = pathname.startsWith("/track/")
    ? "Live tracking"
    : (activeNav?.label ?? globalNav?.label ?? (pathname === "/profile" ? "Profile" : "Overview"));
  const allowedRoutes = roleRoutes[effectiveRole];
  const blocked =
    (globalNav !== undefined && !roleAllowsRoute(effectiveRole, pathname)) ||
    (pathname === "/profile" && effectiveRole === "driver");
  const activeDriver = drivers.find((driver) => driver.id === actingDriverId) ?? drivers[0];
  const activeAccount = activeAccountFor({
    role: effectiveRole,
    profile,
    staff,
    driver: activeDriver,
  });
  const fleetHome: AppRoute = roleGroups[activeRole][0]?.items[0]?.to ?? "/";
  const showFleetReturn = isDriverApp && activeRole !== "driver";
  const activeVehicle = activeDriver
    ? vehicles.find((vehicle) => vehicle.id === activeDriver.vehicleId)
    : undefined;
  const cash = cashTotals(cashRecords);
  const driverCash = activeDriver
    ? cashRecords.filter((record) => record.driverId === activeDriver.id)
    : [];
  const driverOwed = driverCash
    .filter((record) => record.status !== "banked")
    .reduce((total, record) => total + record.amount, 0);
  const unreadTotal = Object.values(unread).reduce((total, value) => total + value, 0);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [responses, setResponses] = useState<{ question: string; answer: string }[]>([]);

  const fleetAlerts: ShellAlert[] = complianceAlerts(vehicles, documents)
    .filter((alert) => alert.tone !== "ok")
    .map((alert) => ({
      id: alert.id,
      title: `${alert.vehicle} · ${alert.label}`,
      detail: `${alert.source} · ${expiryLabel(alert.date)}`,
      to: "/compliance",
      tone: alert.tone === "overdue" ? "danger" : alert.tone === "critical" ? "warn" : "info",
    }));

  const cashAlerts: ShellAlert[] = cashRecords
    .filter((record) => record.status !== "banked")
    .map((record) => {
      const name = drivers.find((driver) => driver.id === record.driverId)?.name ?? record.driverId;
      if (awaitingTier2(record)) {
        return {
          id: record.id,
          title: `Tier-2 signature · ${name}`,
          detail: `${money(record.amount)} counted · owner or admin signs before banking`,
          to: "/approvals",
          tone: "warn",
        };
      }
      return {
        id: record.id,
        title: `${name} cash ${record.status}`,
        detail: `${money(record.amount)} · recorded ${shortDate(record.date)}`,
        to: "/money",
        tone: record.status === "overdue" ? "danger" : "warn",
      };
    });

  const driverDocs = activeVehicle
    ? complianceAlerts(vehicles, documents).filter(
        (alert) => alert.vehicleId === activeVehicle.id && alert.tone !== "ok",
      )
    : [];
  const driverFaults = activeVehicle
    ? faults.filter((fault) => fault.vehicleId === activeVehicle.id && fault.status !== "fixed")
    : [];
  const driverCashAlerts = activeDriver
    ? cashRecords.filter(
        (record) => record.driverId === activeDriver.id && record.status !== "banked",
      )
    : [];
  const unreadThreads = Object.entries(unread).filter(([, count]) => count > 0);
  const expiringDriverDocs = driverDocuments.filter((doc) => expiryTone(doc.expiresOn) !== "ok");
  const staffDocAlerts: ShellAlert[] = expiringDriverDocs.map((doc) => ({
    id: doc.id,
    title: `${drivers.find((driver) => driver.id === doc.driverId)?.name ?? doc.driverId} · ${doc.kind}`,
    detail: `${doc.reference} · ${expiryLabel(doc.expiresOn)}`,
    to: "/compliance",
    tone:
      expiryTone(doc.expiresOn) === "overdue"
        ? "danger"
        : expiryTone(doc.expiresOn) === "critical"
          ? "warn"
          : "info",
  }));
  const driverDocAlerts: ShellAlert[] = activeDriver
    ? expiringDriverDocs
        .filter((doc) => doc.driverId === activeDriver.id)
        .map((doc) => ({
          id: doc.id,
          title: `${doc.kind} · ${doc.reference}`,
          detail: `${expiryLabel(doc.expiresOn)} · renew before dispatch clears you`,
          to: "/driver/profile",
          tone:
            expiryTone(doc.expiresOn) === "overdue"
              ? "danger"
              : expiryTone(doc.expiresOn) === "critical"
                ? "warn"
                : "info",
        }))
    : [];
  const staffSosAlerts: ShellAlert[] = sosAlerts
    .filter((alert) => alert.status !== "resolved")
    .map((alert) => ({
      id: alert.id,
      title: `SOS · ${drivers.find((driver) => driver.id === alert.driverId)?.name ?? alert.driverId}`,
      detail: `${alert.raisedAt} · ${alert.location}`,
      to: "/shifts",
      tone: alert.status === "active" ? "danger" : "warn",
    }));
  const staffIncidentAlerts: ShellAlert[] = incidents
    .filter((incident) => incident.status !== "resolved")
    .map((incident) => ({
      id: incident.id,
      title: `${incident.kind} · ${drivers.find((driver) => driver.id === incident.driverId)?.name ?? incident.driverId}`,
      detail: `${incident.severity} severity · ${incident.location}`,
      to: "/shifts",
      tone: incident.severity === "high" ? "danger" : "warn",
    }));
  const pendingLeaveAlerts: ShellAlert[] = leaveRequests
    .filter((request) => request.status === "pending")
    .map((request) => ({
      id: request.id,
      title: `Leave waiting · ${drivers.find((driver) => driver.id === request.driverId)?.name ?? request.driverId}`,
      detail: `${request.kind} · ${request.days} ${request.days === 1 ? "day" : "days"} · ${shortDate(request.from)}`,
      to: "/approvals",
      tone: "info",
    }));
  const driverSosAlert: ShellAlert[] = activeDriver
    ? sosAlerts
        .filter((alert) => alert.driverId === activeDriver.id && alert.status !== "resolved")
        .map((alert) => ({
          id: alert.id,
          title: alert.status === "active" ? "SOS raised · dispatch paged" : "SOS acknowledged",
          detail: `${alert.raisedAt} · ${alert.location}`,
          to: "/driver/shifts",
          tone: alert.status === "active" ? "danger" : "warn",
        }))
    : [];
  const driverLeaveAlerts: ShellAlert[] = activeDriver
    ? leaveRequests
        .filter((request) => request.driverId === activeDriver.id && request.status !== "declined")
        .map((request) => ({
          id: request.id,
          title:
            request.status === "approved"
              ? `${request.kind} leave approved`
              : `${request.kind} leave waiting`,
          detail: `${request.days} ${request.days === 1 ? "day" : "days"} · ${shortDate(request.from)}`,
          to: "/driver/shifts",
          tone: request.status === "approved" ? "info" : "warn",
        }))
    : [];
  const driverIncidentAlerts: ShellAlert[] = activeDriver
    ? incidents
        .filter(
          (incident) => incident.driverId === activeDriver.id && incident.status !== "resolved",
        )
        .map((incident) => ({
          id: incident.id,
          title: `${incident.kind} · reported`,
          detail: `${incident.status} · ${incident.location}`,
          to: "/driver/shifts",
          tone: incident.status === "open" ? "warn" : "info",
        }))
    : [];
  const driverRoadAlerts: ShellAlert[] = roadReports
    .filter((report) => report.status === "active")
    .map((report) => ({
      id: report.id,
      title: `${roadReportLabels[report.kind]} · ${report.area}`,
      detail: `${report.reportedAt} · about +${report.delayMinutes} min · choose another route`,
      to: "/driver/roads",
      tone: report.kind === "traffic" ? "warn" : "danger",
    }));
  const openFaultList = faults.filter((fault) => fault.status !== "fixed");
  const serviceDueList = vehicles.filter((vehicle) => serviceState(vehicle).tone !== "ok");
  const upcomingHires = hires.filter((hire) => hire.status === "upcoming");

  const alerts: ShellAlert[] =
    effectiveRole === "driver"
      ? [
          ...driverSosAlert,
          ...driverRoadAlerts,
          ...driverIncidentAlerts,
          ...driverLeaveAlerts,
          ...driverDocs.map((alert): ShellAlert => ({
            id: alert.id,
            title: `${alert.vehicle} · ${alert.label}`,
            detail: `${alert.source} · ${expiryLabel(alert.date)}`,
            to: "/driver/vehicle",
            tone: alert.tone === "overdue" ? "danger" : alert.tone === "critical" ? "warn" : "info",
          })),
          ...driverDocAlerts,
          ...driverFaults.map((fault): ShellAlert => ({
            id: fault.id,
            title: `${activeVehicle?.plate ?? "Vehicle"} · ${fault.title}`,
            detail: `${fault.severity} severity · ${fault.status}`,
            to: "/driver/vehicle",
            tone: fault.severity === "high" ? "danger" : "warn",
          })),
          ...driverCashAlerts.map((record): ShellAlert => ({
            id: record.id,
            title: `Cash ${record.status} · ${money(record.amount)}`,
            detail: "Hand in to accounting before cut-off",
            to: "/driver/earnings",
            tone: record.status === "overdue" ? "danger" : "warn",
          })),
          ...arrests
            .filter(
              (record) => record.vehicleId === activeVehicle?.id && record.approval === "pending",
            )
            .map((record): ShellAlert => ({
              id: record.id,
              title: `Ticket waiting for approval · ${money(record.fine)}`,
              detail: `${record.authority} ${record.reference} · owner or manager decides`,
              to: "/driver/vehicle",
              tone: "warn",
            })),
        ]
      : effectiveRole === "accounting"
        ? (settings.alerts.cash ? cashAlerts : []).map((alert): ShellAlert => ({
            ...alert,
            to: "/accounting",
          }))
        : effectiveRole === "sales"
          ? upcomingHires.map((hire): ShellAlert => ({
              id: hire.id,
              title: `${hire.client} · ${hire.destination}`,
              detail: `${hire.days} ${hire.days === 1 ? "day" : "days"} · ${money(hire.price)} · starts ${shortDate(hire.startOn)}`,
              to: "/sales",
              tone: "info",
            }))
          : effectiveRole === "support"
            ? [
                ...staffSosAlerts,
                ...staffIncidentAlerts,
                ...unreadThreads.map(([id, count]): ShellAlert => {
                  const driver = drivers.find((item) => item.id === id);
                  return {
                    id: `unread-${id}`,
                    title: driver?.name ?? id,
                    detail: `${count} unread message${count === 1 ? "" : "s"}`,
                    to: "/chat",
                    tone: "warn",
                  };
                }),
              ]
            : effectiveRole === "mechanic"
              ? [
                  ...openFaultList.map((fault): ShellAlert => ({
                    id: fault.id,
                    title: `${vehicles.find((vehicle) => vehicle.id === fault.vehicleId)?.plate ?? fault.vehicleId} · ${fault.title}`,
                    detail: `${fault.severity} severity · reported ${shortDate(fault.reportedOn)}`,
                    to: "/workshop",
                    tone: fault.severity === "high" ? "danger" : "warn",
                  })),
                  ...serviceDueList.map((vehicle): ShellAlert => ({
                    id: `service-${vehicle.id}`,
                    title: `${vehicle.plate} · ${serviceState(vehicle).label}`,
                    detail: `Last serviced ${shortDate(vehicle.service.lastOn)} · ${vehicle.service.garage}`,
                    to: "/workshop",
                    tone: "info",
                  })),
                ]
              : [
                  ...staffSosAlerts,
                  ...staffIncidentAlerts,
                  ...(effectiveRole === "owner" || effectiveRole === "manager"
                    ? pendingLeaveAlerts
                    : []),
                  ...(effectiveRole === "owner" || effectiveRole === "manager"
                    ? (settings.alerts.tickets ? arrests : [])
                        .filter((record) => record.approval === "pending")
                        .map((record): ShellAlert => ({
                          id: record.id,
                          title: `Ticket waiting for approval · ${vehicles.find((vehicle) => vehicle.id === record.vehicleId)?.plate ?? record.vehicleId}`,
                          detail: `${record.offence} · ${money(record.fine)}`,
                          to: "/approvals",
                          tone: "warn",
                        }))
                    : []),
                  ...(settings.alerts.compliance ? fleetAlerts : []),
                  ...(settings.alerts.compliance ? staffDocAlerts : []),
                  ...(settings.alerts.cash ? cashAlerts : []),
                ];

  const alertCount = alerts.length;

  const menuStats: { value: string; label: string }[] =
    effectiveRole === "driver"
      ? [
          { value: money(driverOwed), label: "Cash to hand in" },
          { value: String(driverFaults.length + driverDocs.length), label: "Vehicle alerts" },
        ]
      : effectiveRole === "accounting"
        ? [
            { value: String(cashAlerts.length), label: "Cash to bank" },
            { value: money(cash.outstanding), label: "Outstanding" },
          ]
        : effectiveRole === "sales"
          ? [
              { value: String(upcomingHires.length), label: "Upcoming hires" },
              {
                value: money(upcomingHires.reduce((total, hire) => total + hire.price, 0)),
                label: "Pipeline",
              },
            ]
          : effectiveRole === "support"
            ? [
                {
                  value: String(
                    supportTickets.filter(
                      (ticket) => ticket.status !== "resolved" && ticket.status !== "closed",
                    ).length,
                  ),
                  label: "Open tickets",
                },
                { value: String(unreadTotal), label: "Unread messages" },
              ]
            : effectiveRole === "mechanic"
              ? [
                  { value: String(openFaultList.length), label: "Open faults" },
                  { value: String(serviceDueList.length), label: "Service due" },
                ]
              : [
                  {
                    value: String(cashRecords.filter(awaitingTier2).length),
                    label: "Tier-2 waiting",
                  },
                  { value: money(cash.outstanding), label: "Cash not banked" },
                ];

  const suggestions =
    effectiveRole === "driver"
      ? ["My trip", "Cash to hand in", "Vehicle alerts"]
      : effectiveRole === "accounting"
        ? ["Cash not banked", "Settlements", "Expenses"]
        : effectiveRole === "sales"
          ? ["Upcoming hires", "Clients", "Pipeline value"]
          : effectiveRole === "support"
            ? ["Waiting threads", "Drivers online", "Cash follow-ups"]
            : effectiveRole === "mechanic"
              ? ["Open faults", "Service due", "Parts fitted"]
              : ["My drivers", "Compliance alerts", "Cash not banked"];

  const roleHome: AppRoute = groups[0]?.items[0]?.to ?? "/";

  function ask(value: string) {
    if (!value.trim()) return;
    setResponses((items) => [
      ...items,
      { question: value.trim(), answer: bastiReply(value, profile.name, drivers) },
    ]);
    setQuestion("");
  }

  const badgeFor = (to: string) => {
    if (to === "/chat" && unreadTotal) return String(unreadTotal);
    if (to === "/approvals") {
      const waiting =
        (can(effectiveRole, "tickets.decide")
          ? arrests.filter((record) => record.approval === "pending").length
          : 0) +
        (can(effectiveRole, "leave.decide")
          ? leaveRequests.filter((request) => request.status === "pending").length
          : 0) +
        (can(effectiveRole, "cash.bank")
          ? cashRecords.filter((record) => record.status !== "banked").length
          : 0);
      return waiting ? String(waiting) : null;
    }
    if (to === "/support/tickets") {
      if (!can(effectiveRole, "support.tickets")) return null;
      const open = supportTickets.filter(
        (ticket) => ticket.status !== "resolved" && ticket.status !== "closed",
      ).length;
      return open ? String(open) : null;
    }
    const count = alerts.filter((alert) => alert.to === to).length;
    return count ? String(count) : null;
  };

  const navLinks = (onNavigate?: () => void, context: "sidebar" | "menu" = "menu") => (
    <nav
      className="nav-groups"
      aria-label={context === "sidebar" ? "Workspace navigation" : "Main navigation"}
    >
      {groups.map((group) => {
        const items = group.items.filter((item) => allowedRoutes.includes(item.to));
        if (!items.length) return null;
        return (
          <div className="nav-group" key={group.label}>
            <p className="nav-group-label">{group.label}</p>
            {items.map(({ to, label, icon: Icon }) => {
              const badge = badgeFor(to);
              const hasChildRoute = groups.some((candidate) =>
                candidate.items.some((item) => item.to !== to && item.to.startsWith(`${to}/`)),
              );
              const visibleChildIsCurrent = group.items.some(
                (item) =>
                  item.to !== to && (pathname === item.to || pathname.startsWith(`${item.to}/`)),
              );
              return (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: to === "/" || (hasChildRoute && visibleChildIsCurrent) }}
                  className={context === "sidebar" ? "nav-link app-sidebar-link" : "nav-link"}
                  onClick={onNavigate}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                  {badge && (
                    <>
                      {" "}
                      <span className="nav-badge">{badge}</span>{" "}
                      <span className="sr-only">open alerts</span>
                    </>
                  )}
                  {to === activeNav?.to && (
                    <ChevronRight className="nav-chevron" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="app-shell app-frame">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <aside className="app-sidebar" aria-label="Workspace navigation">
        <Link to={roleHome} className="sidebar-brand">
          <span className="sidebar-brand-mark" aria-hidden="true">
            ON
          </span>
          <span className="sidebar-brand-copy">
            <strong>{profile.fleet}</strong> <small>Fleet OS</small>
          </span>
        </Link>
        <div className="sidebar-scroll">{navLinks(undefined, "sidebar")}</div>
        <div className="sidebar-footer">
          <Link
            to={profileRoute}
            className="sidebar-account"
            aria-label={`Open profile for ${activeAccount.name}`}
          >
            <span className="sidebar-avatar" aria-hidden="true">
              {activeAccount.photo ? (
                <img src={activeAccount.photo} alt="" />
              ) : (
                activeAccount.initials
              )}
            </span>
            <span className="sidebar-account-copy">
              <strong>{activeAccount.name}</strong>{" "}
              <small>
                {activeAccount.roleLabel} · {activeAccount.accountId}
              </small>
            </span>
            <ChevronRight aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="sidebar-support"
            onClick={() => setAssistantOpen(true)}
            aria-label="Ask Basti"
          >
            <CircleHelp aria-hidden="true" />
            Ask Basti
          </button>
        </div>
      </aside>

      <div className="app-stage">
        <header className="app-bar">
          <div className="app-bar-inner">
            <Link to={roleHome} className="app-brand">
              <span className="app-brand-copy">
                <strong>{profile.fleet}</strong> <small>Fleet OS</small>
              </span>
            </Link>

            <div className="app-context">
              <strong>{current}</strong>{" "}
              <small>
                {activeAccount.roleLabel} · {activeAccount.accountId}
                {isDriverApp && activeRole !== "driver" ? " · driver preview" : ""}
              </small>
            </div>

            <div className="app-bar-actions">
              {showFleetReturn && (
                <Button variant="ghost" size="sm" className="fleet-return" asChild>
                  <Link to={fleetHome}>
                    <Building2 aria-hidden="true" />
                    <span className="fleet-return-label">Fleet console</span>
                  </Link>
                </Button>
              )}
              <Link
                to={profileRoute}
                className={`role-chip ${effectiveRole === "owner" ? "" : "acting"}`}
                aria-label={`Active role: ${activeAccount.roleLabel}. Manage roles in your profile`}
              >
                <ShieldCheck aria-hidden="true" />
                {activeAccount.roleLabel}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="ask-button"
                aria-label="Ask Basti"
                onClick={() => setAssistantOpen(true)}
              >
                <CircleHelp aria-hidden="true" />
                <span className="ask-label">Ask Basti</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="bell-button"
                aria-label={`Notifications${alerts.length ? `, ${alerts.length} open` : ""}`}
                title="Notifications"
                onClick={() => setNotifications(true)}
              >
                <Bell aria-hidden="true" />
                {alerts.length > 0 && (
                  <>
                    <span className="bell-badge">{alerts.length}</span>{" "}
                    <span className="sr-only">open alerts</span>
                  </>
                )}
              </Button>
              <Link
                to={profileRoute}
                className="avatar topbar-avatar"
                aria-label={`Open profile for ${activeAccount.name}`}
              >
                {activeAccount.photo ? (
                  <img src={activeAccount.photo} alt="" />
                ) : (
                  activeAccount.initials
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="app-main" id="main-content">
          <div className="page-view" key={pathname}>
            {blocked ? (
              <section className="access-blocked" aria-labelledby="access-blocked-title">
                <span className="access-blocked-icon" aria-hidden="true">
                  <ShieldCheck />
                </span>
                <p className="eyebrow">Role scope · {activeAccount.roleLabel}</p>
                <h1 id="access-blocked-title">{current} is outside this role</h1>
                <p>
                  The {activeAccount.roleLabel.toLowerCase()} workspace covers{" "}
                  {accountRoleScopes[effectiveRole].join(", ")}. This screen belongs to another
                  role.
                </p>
                <div className="access-blocked-actions">
                  <Button asChild>
                    <Link to={roleHome}>Open {activeAccount.roleLabel} workspace</Link>
                  </Button>
                  {activeRole === "owner" ? (
                    <Button variant="outline" asChild>
                      <Link to="/profile">Manage roles</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => switchRole("owner")}>
                      Switch to Owner
                    </Button>
                  )}
                </div>
              </section>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <nav className="app-dock" aria-label="Primary navigation">
        <div className="app-dock-inner">
          {dockTabs
            .filter((tab) => allowedRoutes.includes(tab.to))
            .map(({ to, label, icon: Icon }) => {
              const badge = to === "/chat" ? unreadTotal : Number(badgeFor(to) ?? 0);
              return (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact: to === "/" }}
                  className="dock-item"
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                  {badge > 0 && (
                    <>
                      {" "}
                      <span className="dock-badge">{badge}</span>{" "}
                      <span className="sr-only">open alerts</span>
                    </>
                  )}
                </Link>
              );
            })}
          <button
            type="button"
            className={`dock-item ${menuOpen ? "active" : ""}`}
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
          >
            <MoreHorizontal aria-hidden="true" />
            <span>More</span>
            {alertCount > 0 && (
              <>
                {" "}
                <span className="dock-badge">{alertCount}</span>{" "}
                <span className="sr-only">open alerts</span>
              </>
            )}
          </button>
        </div>
      </nav>

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="menu-sheet app-dialog">
          <DialogTitle>{activeAccount.roleLabel} menu</DialogTitle>
          <DialogDescription>
            {activeAccount.name} · {profile.fleet} · {accountRoleScopes[effectiveRole].join(" · ")}
          </DialogDescription>
          <div className="menu-summary">
            {menuStats.map((stat) => (
              <span key={stat.label}>
                <strong>{stat.value}</strong> <small>{stat.label}</small>
              </span>
            ))}
          </div>
          {navLinks(() => setMenuOpen(false), "menu")}
          <Button variant="outline" asChild>
            <Link to={profileRoute} onClick={() => setMenuOpen(false)}>
              <UserRound aria-hidden="true" />
              {effectiveRole === "driver" ? "My driver profile" : "Fleet profile & roles"}
            </Link>
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={notifications} onOpenChange={setNotifications}>
        <DialogContent className="app-dialog">
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>
            {activeAccount.roleLabel} alerts · {activeAccount.name}
          </DialogDescription>
          {alerts.length ? (
            <div className="dialog-section">
              <p className="dialog-section-label">Current alerts</p>
              <div className="notification-list">
                {alerts.slice(0, 8).map((alert) => (
                  <Link
                    key={alert.id}
                    to={alert.to}
                    className="notification-row"
                    onClick={() => setNotifications(false)}
                  >
                    <span className="notification-icon" aria-hidden="true">
                      <Bell />
                    </span>
                    <span className="notification-copy">
                      <strong>{alert.title}</strong> <small>{alert.detail}</small>
                    </span>
                    <Tag tone={alert.tone}>{alert.tone === "danger" ? "Act now" : "Review"}</Tag>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state compact">
              <Bell aria-hidden="true" />
              <h3>All caught up</h3>
              <p>No alerts for this {activeAccount.roleLabel.toLowerCase()} account right now.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}>
        <DialogContent className="app-dialog">
          <DialogTitle className="dialog-title-with-icon">
            <CircleHelp aria-hidden="true" />
            Ask Basti
          </DialogTitle>
          <DialogDescription>Ask about drivers, cash, hires or support.</DialogDescription>
          <div className="assistant-thread" aria-live="polite">
            {responses.length === 0 ? (
              <p className="assistant-empty">What would you like to check?</p>
            ) : (
              responses.map((response, index) => (
                <div className="assistant-exchange" key={index}>
                  <p className="assistant-question">{response.question}</p>
                  <p className="assistant-answer">{response.answer}</p>
                </div>
              ))
            )}
          </div>
          <div className="assistant-suggestions">
            {suggestions.map((q) => (
              <Button key={q} variant="secondary" size="sm" onClick={() => ask(q)}>
                {q}
              </Button>
            ))}
          </div>
          <form
            className="message-form assistant-form"
            onSubmit={(event) => {
              event.preventDefault();
              ask(question);
            }}
          >
            <Input
              aria-label="Ask a question"
              placeholder="Ask about your account…"
              value={question}
              maxLength={500}
              onChange={(event) => setQuestion(event.target.value)}
            />
            <Button size="icon" aria-label="Send question" disabled={!question.trim()}>
              <Send />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function workspaceRoute(role: AccountRole): AppRoute {
  return roleGroups[role][0]?.items[0]?.to ?? "/";
}

/** The sidebar/menu navigation for a role, without icons. */
export function navigationFor(role: AccountRole) {
  return roleGroups[role].map((group) => ({
    label: group.label,
    items: group.items.map((item) => ({ to: item.to, label: item.label })),
  }));
}

/** The mobile dock tabs for a role. */
export function dockFor(role: AccountRole) {
  return roleDock[role].map((tab) => ({ to: tab.to, label: tab.label }));
}

/** Reuse the shell's route gate so shared screens never link somewhere the role cannot open. */
export function canOpenRoute(role: AccountRole, route: AppRoute) {
  return roleAllowsRoute(role, route);
}

export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Onny4 taxis` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · Onny4 taxis` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
