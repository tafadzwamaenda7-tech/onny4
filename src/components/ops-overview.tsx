import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Banknote,
  CarFront,
  ChevronRight,
  CircleAlert,
  Clock3,
  KeyRound,
  MapPin,
  Navigation,
  Plus,
  ShieldCheck,
  Star,
  UsersRound,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { canOpenRoute, DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { FleetMap, Metric, Tag } from "@/components/ops-ui";
import { RideOperationsSummary } from "@/components/ride-ops";
import {
  cashTotals,
  complianceAlerts,
  complianceScore,
  daysUntil,
  DEMO_AS_OF_LABEL,
  expiryLabel,
  money,
  openFaults,
  serviceState,
} from "@/lib/fleet-sample";
import { fleetRating, sampleTrips, tripSummary } from "@/lib/driver-sample";
import { reviewAllTarget } from "@/lib/workflow-links";

function shortDate(iso: string) {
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

export function OverviewPage() {
  const {
    profile,
    drivers,
    vehicles,
    documents,
    faults,
    cashRecords,
    assignments,
    audit,
    settlements,
    arrests,
    activeRole,
  } = useDriverState();

  const cash = cashTotals(cashRecords);
  const warnings = complianceAlerts(vehicles, documents).filter((alert) => alert.tone !== "ok");
  const score = complianceScore(documents);
  const open = openFaults(faults);
  const active = assignments.filter((assignment) => assignment.status !== "completed");
  const onDuty = assignments.filter((assignment) => assignment.status === "active");
  const busyDrivers = new Set(active.map((assignment) => assignment.driverId));
  const freeDrivers = drivers.filter(
    (driver) => driver.status === "online" && !busyDrivers.has(driver.id),
  );
  const workshop = vehicles.filter((vehicle) => vehicle.status === "workshop").length;
  const liveTrackers = vehicles.filter((vehicle) => vehicle.tracker.active).length;
  const yesterday = tripSummary(sampleTrips);
  const settlement = settlements.find((item) => item.status === "pending");
  const rating = fleetRating(drivers);
  const trackedVehicle = vehicles.find((vehicle) =>
    onDuty.some((assignment) => assignment.driverId === vehicle.driverId),
  );

  const alerts = [
    ...arrests
      .filter((record) => record.approval === "pending")
      .map((record) => ({
        id: record.id,
        tone: "warn" as const,
        title: "Ticket waiting for approval",
        detail: `${vehicles.find((vehicle) => vehicle.id === record.vehicleId)?.plate ?? record.vehicleId} · ${record.offence} · ${money(record.fine)}`,
        to: "/approvals" as const,
      })),
    ...warnings
      .filter((warning) => warning.tone !== "soon")
      .slice(0, 3)
      .map((warning) => ({
        id: warning.id,
        tone: warning.tone === "overdue" ? "danger" : "warn",
        title:
          warning.tone === "overdue" ? `${warning.label} expired` : `${warning.label} expiring`,
        detail: `${warning.vehicle} · ${expiryLabel(warning.date)}`,
        to: "/compliance" as const,
      })),
    ...open.slice(0, 2).map((fault) => {
      const vehicle = vehicles.find((item) => item.id === fault.vehicleId);
      return {
        id: fault.id,
        tone: fault.severity === "high" ? "danger" : "warn",
        title: fault.title,
        detail: vehicle?.plate ?? fault.vehicleId,
        to: "/fleet" as const,
      };
    }),
    ...cashRecords
      .filter((record) => record.status === "overdue")
      .map((record) => ({
        id: record.id,
        tone: "warn" as const,
        title: "Cash not banked",
        detail: `${drivers.find((driver) => driver.id === record.driverId)?.name ?? record.driverId} · ${money(record.amount)} since ${shortDate(record.date)}`,
        to: "/money" as const,
      })),
  ].slice(0, 5);

  const dueSoon = documents.filter((doc) => {
    const days = daysUntil(doc.expiresOn);
    return days >= 0 && days <= 30;
  }).length;

  return (
    <DriverShell>
      <section className="home-greeting">
        <div>
          <span className="home-kicker">{DEMO_AS_OF_LABEL}</span>
          <h1>
            {onDuty.length} on the road.
            <br />
            {alerts.length} decision{alerts.length === 1 ? "" : "s"} waiting.
          </h1>
          <p>
            {profile.fleet} · {freeDrivers.length} drivers free · {workshop} in workshop. Assign the
            next job from Dispatch.
          </p>
          <Button asChild className="lime-button">
            <Link to="/dispatch">
              <Plus />
              Assign work
            </Link>
          </Button>
        </div>
        <span className="rating-badge">
          <Star />
          Fleet rating {rating ? rating.toFixed(1) : "—"}
        </span>
      </section>

      <section className="live-map-card">
        <FleetMap compact />
        <div className="live-map-top">
          <span className="live-pill">
            <span className="pulse-dot" />
            Live · {liveTrackers} trackers
          </span>
          {trackedVehicle ? (
            <Link
              to="/track/$vehicleId"
              params={{ vehicleId: trackedVehicle.id }}
              className="map-jump"
              aria-label={`Track ${trackedVehicle.plate} live`}
            >
              <Navigation />
            </Link>
          ) : (
            <Link to="/dispatch" className="map-jump" aria-label="Open live dispatch">
              <Navigation />
            </Link>
          )}
        </div>
        <div className="live-map-sheet">
          <div className="live-stats">
            <div>
              <strong>{onDuty.length}</strong> <small>On the road</small>
            </div>
            <div>
              <strong>{freeDrivers.length}</strong> <small>Free now</small>
            </div>
            <div>
              <strong>{workshop}</strong> <small>Workshop</small>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/dispatch">
              Open board
              <ChevronRight />
            </Link>
          </Button>
        </div>
      </section>

      <RideOperationsSummary />

      {alerts.length > 0 && (
        <section className="app-section">
          <div className="app-section-head">
            <h2>Decisions waiting</h2>
            <Link to={reviewAllTarget(alerts)}>
              Review all
              <ChevronRight />
            </Link>
          </div>
          <div className="alert-scroll">
            {alerts.map((alert) => (
              <Link key={alert.id} to={alert.to} className={`app-alert ${alert.tone}`}>
                <span className="app-alert-icon">
                  {alert.tone === "danger" ? <CircleAlert /> : <Clock3 />}
                </span>
                <span className="app-alert-copy">
                  <strong>{alert.title}</strong> <small>{alert.detail}</small>
                </span>
                <ChevronRight />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="quick-actions">
        <Link to="/dispatch" className="quick-pill">
          <span>
            <ShieldCheck />
          </span>
          Pre-trip
        </Link>
        <Link to="/compliance" className="quick-pill">
          <span>
            <Clock3 />
          </span>
          Renewals
        </Link>
        <Link to="/money" className="quick-pill">
          <span>
            <Banknote />
          </span>
          Bank cash
        </Link>
        {canOpenRoute(activeRole, "/team") && (
          <Link to="/team" className="quick-pill">
            <span>
              <UsersRound />
            </span>
            Team
          </Link>
        )}
      </div>

      <section className="app-section">
        <div className="app-section-head">
          <h2>On the road</h2>
          <Link to="/dispatch">
            Dispatch
            <ChevronRight />
          </Link>
        </div>
        <div className="ride-scroll">
          {active.slice(0, 5).map((assignment) => {
            const driver = drivers.find((item) => item.id === assignment.driverId);
            const vehicle = vehicles.find((item) => item.id === assignment.vehicleId);
            if (!driver) return null;
            return (
              <Link
                key={assignment.id}
                to="/drivers/$driverId"
                params={{ driverId: driver.id }}
                className="ride-card"
              >
                <div className="ride-top">
                  <span className="avatar">{initialsOf(driver.name)}</span>
                  <Tag tone={assignment.status === "active" ? "success" : "info"}>
                    {assignment.status === "active" ? "On trip" : "Scheduled"}
                  </Tag>
                </div>
                <strong>{driver.name}</strong>{" "}
                <small>{vehicle ? vehicle.plate : driver.vehicle}</small>
                <div className="ride-dest">
                  <MapPin />
                  <span>
                    <strong>{assignment.destination}</strong>{" "}
                    <small>
                      {assignment.kind} · {money(assignment.fare)}
                    </small>
                  </span>
                </div>
              </Link>
            );
          })}
          {freeDrivers.map((driver) => {
            const vehicle = vehicles.find((item) => item.driverId === driver.id);
            return (
              <Link
                key={driver.id}
                to="/drivers/$driverId"
                params={{ driverId: driver.id }}
                className="ride-card free"
              >
                <div className="ride-top">
                  <span className="avatar">{initialsOf(driver.name)}</span>
                  <Tag tone="neutral">Free</Tag>
                </div>
                <strong>{driver.name}</strong>{" "}
                <small>{vehicle ? vehicle.plate : driver.vehicle}</small>
                <div className="ride-dest">
                  <Navigation />
                  <span>
                    <strong>Ready to assign</strong> <small>Assign from Dispatch</small>
                  </span>
                </div>
              </Link>
            );
          })}
          {!active.length && !freeDrivers.length && (
            <div className="empty-state compact">
              <CarFront />
              <h3>No drivers on the road</h3>
              <p>Create a driver sub-account, then assign the first shift.</p>
            </div>
          )}
        </div>
      </section>

      <section className="money-banner">
        <div className="money-banner-top">
          <span>Company account</span>
          <Tag tone="success">Connected</Tag>
        </div>
        <strong className="money-big">{settlement ? money(settlement.amount) : money(0)}</strong>{" "}
        <small className="money-caption">Next settlement · 18:00 · CBZ Bank •••• 4821</small>
        <div className="money-split">
          <span>
            <small>Cash not banked</small>
            <strong>{money(cash.outstanding)}</strong>
          </span>
          <span>
            <small>Overdue from drivers</small>
            <strong>{money(cash.overdue)}</strong>
          </span>
          <Link to="/money" aria-label="Open company money">
            <ArrowUpRight />
          </Link>
        </div>
      </section>

      <section className="app-section">
        <div className="app-section-head">
          <h2>Fleet pulse</h2>
          <span className="app-section-note">Last 24h · live exceptions</span>
        </div>
        <div className="app-metrics">
          <Metric
            label="Fares yesterday"
            value={money(yesterday.fare)}
            caption={`${yesterday.count} trips logged`}
            icon={<Banknote />}
          />
          <Metric
            label="Cash to bank"
            value={money(cash.outstanding)}
            caption={cash.overdue ? `${money(cash.overdue)} overdue` : "All banked"}
            tone={cash.overdue ? "warn" : "success"}
            icon={<KeyRound />}
          />
          <Metric
            label="Compliance"
            value={`${score}%`}
            caption={`${dueSoon} renewals in 30 days`}
            tone={score < 100 ? "warn" : "success"}
            icon={<ShieldCheck />}
          />
          <Metric
            label="Open faults"
            value={String(open.length)}
            caption={`${workshop} vehicles in workshop`}
            tone={open.length ? "danger" : "success"}
            icon={<Wrench />}
          />
        </div>
      </section>

      <section className="app-section">
        <div className="app-section-head">
          <h2>Fleet</h2>
          <Link to="/fleet">
            Open fleet
            <ChevronRight />
          </Link>
        </div>
        <div className="app-list">
          {vehicles.map((vehicle) => {
            const service = serviceState(vehicle);
            const tone =
              service.tone === "ok" ? "success" : service.tone === "due" ? "warn" : "danger";
            const vehicleAlerts = complianceAlerts([vehicle], documents).filter(
              (alert) => alert.tone !== "ok",
            );
            const driver = drivers.find((item) => item.id === vehicle.driverId);
            return (
              <Link
                key={vehicle.id}
                to="/fleet/$vehicleId"
                params={{ vehicleId: vehicle.id }}
                className="app-list-row"
              >
                <span className="app-list-icon">
                  <CarFront />
                </span>
                <span className="app-list-copy">
                  <strong>{vehicle.plate}</strong>{" "}
                  <small>
                    {vehicle.id} · {driver?.name.split(" ")[0] ?? "No driver"} ·{" "}
                    {vehicle.odometer.toLocaleString()} km
                  </small>
                </span>
                <span className="app-list-meta">
                  <Tag tone={tone}>{service.tone === "ok" ? "Serviced" : service.label}</Tag>
                  {vehicleAlerts.length > 0 && (
                    <small>
                      {vehicleAlerts.length} doc{vehicleAlerts.length === 1 ? "" : "s"}
                    </small>
                  )}
                </span>
                <ChevronRight />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="app-section">
        <div className="app-section-head">
          <h2>Audit trail</h2>
          <span className="app-section-note">Logged actions</span>
        </div>
        <div className="app-list activity">
          {audit.slice(0, 4).map((entry) => (
            <div className="activity-row" key={entry.id}>
              <span className="audit-dot" />
              <span>
                <strong>{entry.action}</strong>{" "}
                <small>
                  {entry.target} · {entry.proof}
                </small>
                <small>
                  {entry.actor} · {entry.at}
                </small>
              </span>
            </div>
          ))}
        </div>
      </section>
    </DriverShell>
  );
}
