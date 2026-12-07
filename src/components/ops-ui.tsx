import { useState, type ReactNode } from "react";
import { MapPin, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDriverState } from "@/components/driver-state";
import { TileMap } from "@/components/tile-map";
import { type TrackDestination } from "@/lib/driver-sample";
import { demandHeatSpots } from "@/lib/heatmap";
import { reportsAlongRoute, roadReportLabels } from "@/lib/road-assistant";
import { DEMO_AS_OF_LABEL } from "@/lib/fleet-sample";
import {
  estimateTrip,
  HARARE_CBD,
  pointForPlace,
  routeBounds,
  routePosition,
  type RoadRoute,
} from "@/lib/road-route";

export type PageHeaderProps = {
  label: string;
  title: string;
  description: string;
  action?: ReactNode;
};

export function PageHeader({ label, title, description, action }: PageHeaderProps) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function OpsHeading(props: PageHeaderProps) {
  return <PageHeader {...props} />;
}

export type MetricTone = "neutral" | "success" | "warn" | "danger" | "info";
export type MetricVariant = "card" | "strip" | "hero";

export type MetricProps = {
  label: string;
  value: string;
  caption?: string;
  tone?: MetricTone;
  icon?: ReactNode;
  variant?: MetricVariant;
};

export function Metric({
  label,
  value,
  caption,
  tone = "neutral",
  icon,
  variant = "card",
}: MetricProps) {
  const variantClass = variant === "card" ? "" : ` metric-${variant}`;
  return (
    <div className={`metric metric-${tone}${variantClass}`}>
      <span className="metric-label">
        {icon}
        {label}
      </span>
      <strong>{value}</strong>
      {caption && <small>{caption}</small>}
    </div>
  );
}

export type PanelDensity = "default" | "compact" | "roomy";

export type PanelProps = {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  density?: PanelDensity;
  tone?: "default" | "muted";
  flush?: boolean;
};

export function Panel({
  title,
  subtitle,
  action,
  children,
  className = "",
  density = "default",
  tone = "default",
  flush = false,
}: PanelProps) {
  const classes = [
    "ops-panel",
    density === "compact" ? "ops-panel-compact" : "",
    density === "roomy" ? "ops-panel-roomy" : "",
    tone === "muted" ? "ops-panel-muted" : "",
    flush ? "ops-panel-flush" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <section className={classes}>
      {(title || action) && (
        <div className="section-heading ops-panel-heading">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <span className="ops-panel-subtitle">{subtitle}</span>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export type CompactMetricProps = Omit<MetricProps, "variant">;

export type StatStripProps = {
  items: (CompactMetricProps & { id?: string })[];
  className?: string;
};

export function StatStrip({ items, className = "" }: StatStripProps) {
  return (
    <div className={["stat-strip", className].filter(Boolean).join(" ")}>
      {items.map((item, index) => {
        const { id, ...metric } = item;
        return <Metric key={id ?? `${item.label}-${index}`} {...metric} variant="strip" />;
      })}
    </div>
  );
}

export function HeroMetric(props: CompactMetricProps) {
  return <Metric {...props} variant="hero" />;
}

export type ActionRowProps = {
  title: string;
  detail?: ReactNode;
  icon?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function ActionRow({ title, detail, icon, meta, action, className = "" }: ActionRowProps) {
  return (
    <div className={["action-row", className].filter(Boolean).join(" ")}>
      {icon && (
        <span className="action-row-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="action-row-copy">
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </span>
      {(meta || action) && (
        <span className="action-row-meta">
          {meta}
          {action}
        </span>
      )}
    </div>
  );
}

export function DemoNote({ children }: { children?: ReactNode }) {
  return <p className="demo-note">{children ?? DEMO_AS_OF_LABEL}</p>;
}

export function Tag({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "warn" | "danger" | "info" | "accent";
  children: ReactNode;
}) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="ops-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Choice({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
  label: string;
}) {
  return (
    <select
      className="ops-select"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="dialog-actions">
          <Button variant="outline" onClick={onClose}>
            Keep it
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            <Trash2 />
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Notice({
  children,
  tone = "success",
}: {
  children: ReactNode;
  tone?: "success" | "warn";
}) {
  return (
    <div className={`save-notice${tone === "warn" ? " save-notice-warn" : ""}`} role="status">
      {children}
    </div>
  );
}

export function TrackMap({
  vehicleId,
  destination,
  progress,
  live = true,
  route,
}: {
  vehicleId: string;
  destination: TrackDestination;
  progress: number;
  live?: boolean;
  route?: RoadRoute | null;
}) {
  const { vehicles, locations, roadReports } = useDriverState();
  const vehicle = vehicles.find((item) => item.id === vehicleId);
  const location = locations.find((item) => item.vehicleId === vehicleId);
  const visibleRoadReports = route && live ? reportsAlongRoute(route, roadReports, 0.55) : [];
  const origin = pointForPlace(location?.area) ?? HARARE_CBD;
  const destinationPoint = pointForPlace(destination.name) ?? HARARE_CBD;
  const geometry = route?.geometry ?? [];
  const travelled = routePosition(geometry, progress) ?? origin;
  const ahead = routePosition(geometry, Math.min(1, progress + 0.01)) ?? travelled;
  const bearing =
    geometry.length > 1
      ? (Math.atan2(
          (ahead.lng - travelled.lng) * Math.cos((travelled.lat * Math.PI) / 180),
          ahead.lat - travelled.lat,
        ) *
          180) /
        Math.PI
      : 0;
  const bounds = !live
    ? routeBounds([
        { lat: origin.lat - 0.003, lng: origin.lng - 0.003 },
        { lat: origin.lat + 0.003, lng: origin.lng + 0.003 },
      ])
    : geometry.length > 1
      ? routeBounds(geometry)
      : routeBounds([origin, destinationPoint]);

  return (
    <div className="track-map">
      <TileMap
        bounds={bounds}
        zoom={14}
        className="track-tile-map"
        ariaLabel={
          live
            ? `Map of ${vehicle?.plate ?? "vehicle"} on the way to ${destination.name}`
            : `Map position of ${vehicle?.plate ?? "vehicle"} in ${location?.area ?? "Harare"}`
        }
      >
        {(project) => {
          const car = project(travelled);
          const target = project(destinationPoint);
          const routePath = geometry
            .map((point, index) => {
              const screen = project(point);
              return `${index === 0 ? "M" : "L"}${screen.x.toFixed(1)} ${screen.y.toFixed(1)}`;
            })
            .join(" ");
          return (
            <>
              {live && routePath && (
                <svg className="map-overlay" aria-hidden="true">
                  <path className="track-route-base" d={routePath} />
                  <path
                    className="track-route-done"
                    d={routePath}
                    pathLength={100}
                    style={{ strokeDasharray: `${Math.min(100, progress * 100)} 100` }}
                  />
                </svg>
              )}
              {live && (
                <span
                  className="map-dest"
                  style={{ left: target.x, top: target.y }}
                  aria-hidden="true"
                >
                  <span className="map-dest-pulse" />
                  <span className="map-dest-dot" />
                </span>
              )}
              {visibleRoadReports.map((report) => {
                const position = project(report.point);
                return (
                  <span
                    key={report.id}
                    className={`road-alert-marker track-alert-marker ${report.kind}`}
                    style={{ left: position.x, top: position.y }}
                    role="img"
                    aria-label={`${roadReportLabels[report.kind]} in ${report.area}`}
                    title={`${roadReportLabels[report.kind]} · ${report.area}`}
                  >
                    <TriangleAlert />
                  </span>
                );
              })}
              <span
                className={`map-car ${live ? "" : "parked"}`}
                style={{
                  left: car.x,
                  top: car.y,
                  transform: `translate(-50%, -50%) rotate(${bearing}deg)`,
                }}
                aria-hidden="true"
              >
                <span className="map-car-halo" />
                <span className="map-car-body" />
                <span className="map-car-arrow" />
              </span>
              {live && (
                <span className="track-pin-label" style={{ left: target.x, top: target.y }}>
                  <strong>{destination.name}</strong>{" "}
                  <small>
                    {route
                      ? `${route.distanceKm.toFixed(1)} km · ${route.minutes} min by road`
                      : `${destination.distance} km from CBD`}
                  </small>
                </span>
              )}
            </>
          );
        }}
      </TileMap>
    </div>
  );
}

export function FleetMap({ compact = false }: { compact?: boolean }) {
  const { vehicles, locations, assignments, tripProgress, surgeZones, rides } = useDriverState();
  const [layer, setLayer] = useState<"live" | "heat">("live");
  const heat = demandHeatSpots(surgeZones, rides);
  const areaCounts = new Map<string, number>();
  const pinned = locations.flatMap((location) => {
    const vehicle = vehicles.find((item) => item.id === location.vehicleId);
    const base = pointForPlace(location.area);
    if (!vehicle || !base) return [];
    const seen = areaCounts.get(location.area) ?? 0;
    areaCounts.set(location.area, seen + 1);
    // Several vehicles share one depot; fan them out slightly so every plate stays visible.
    const angle = seen * 2.4;
    const point = {
      lat: base.lat + Math.sin(angle) * 0.0022 * seen,
      lng: base.lng + Math.cos(angle) * 0.0022 * seen,
    };
    const assignment = assignments.find(
      (item) => item.vehicleId === vehicle.id && item.status === "active",
    );
    const target = assignment ? pointForPlace(assignment.destination) : undefined;
    const progress = assignment
      ? Math.min(0.97, Math.max(0, tripProgress[assignment.id] ?? 0.24))
      : 0;
    const position = target ? (routePosition([point, target], progress) ?? point) : point;
    const eta = target && assignment ? estimateTrip(point, target, progress).etaMinutes : null;
    return [
      {
        location,
        vehicle,
        point,
        position,
        target,
        progress,
        eta,
        destination: assignment?.destination,
        assignmentId: assignment?.id,
      },
    ];
  });
  // Include hotspots in the frame so the whole demand picture stays visible.
  const framePoints =
    layer === "heat" && heat.length > 0
      ? [...pinned.map((item) => item.point), ...heat.map((spot) => spot.point)]
      : pinned.map((item) => item.point);
  const bounds =
    framePoints.length > 1
      ? routeBounds(framePoints)
      : routeBounds([
          framePoints[0] ?? HARARE_CBD,
          {
            lat: (framePoints[0] ?? HARARE_CBD).lat + 0.01,
            lng: (framePoints[0] ?? HARARE_CBD).lng + 0.01,
          },
        ]);
  const samplePickups = heat.reduce((total, spot) => total + spot.rides, 0);

  return (
    <div className={`fleet-map ${compact ? "compact" : ""} ${layer === "heat" ? "heat-on" : ""}`}>
      <div className="fleet-map-toggle" role="group" aria-label="Map layer">
        <button type="button" aria-pressed={layer === "live"} onClick={() => setLayer("live")}>
          Live positions
        </button>
        <button
          type="button"
          aria-pressed={layer === "heat"}
          onClick={() => setLayer("heat")}
          title="Pickup demand by surge zone"
        >
          Demand heat
        </button>
      </div>
      <TileMap
        bounds={bounds}
        className="fleet-tile-map"
        ariaLabel={
          layer === "heat"
            ? "Heat map of rider demand around Harare"
            : "Map of fleet vehicles in Harare"
        }
      >
        {(project) => {
          const routes = pinned.flatMap((item) =>
            item.target && item.assignmentId
              ? [{ ...item, start: project(item.point), end: project(item.target) }]
              : [],
          );
          return (
            <>
              {layer === "heat" && (
                <div className="heat-layer" aria-hidden="true">
                  {heat.map((spot) => {
                    const position = project(spot.point);
                    const diameter = 58 + spot.weight * 120;
                    return (
                      <span
                        key={spot.id}
                        className={`heat-blob ${spot.demand}`}
                        style={{
                          left: position.x - diameter / 2,
                          top: position.y - diameter / 2,
                          width: diameter,
                          height: diameter,
                          opacity: 0.3 + spot.weight * 0.45,
                        }}
                      >
                        <b>{spot.name}</b>
                        <small>x{spot.multiplier.toFixed(2)}</small>
                      </span>
                    );
                  })}
                </div>
              )}
              {layer === "live" && routes.length > 0 && (
                <svg className="map-overlay" aria-hidden="true">
                  {routes.map((item) => (
                    <line
                      key={item.assignmentId}
                      className="fleet-route-line"
                      x1={item.start.x}
                      y1={item.start.y}
                      x2={item.end.x}
                      y2={item.end.y}
                    />
                  ))}
                </svg>
              )}
              {pinned.map(({ location, vehicle, position, eta, destination, assignmentId }) => {
                const screen = project(position);
                return (
                  <span
                    key={location.vehicleId}
                    className={`fleet-pin ${vehicle.status === "workshop" ? "workshop" : vehicle.tracker.active ? "live" : "offline"} ${assignmentId ? "moving" : ""}`}
                    style={{ left: screen.x, top: screen.y }}
                  >
                    <span className="fleet-pin-dot" />
                    <span className="fleet-pin-label">
                      <strong>{vehicle.plate}</strong>{" "}
                      <small>
                        {destination && eta !== null
                          ? `${destination} · ETA ${eta} min`
                          : location.area}
                      </small>
                    </span>
                  </span>
                );
              })}
            </>
          );
        }}
      </TileMap>
      <div className="map-caption">
        <span className="status-dot" />
        {layer === "heat" ? (
          <>
            Pickup demand <span>·</span> {heat.length} hot zones <span>·</span> {samplePickups}{" "}
            sample rides
          </>
        ) : (
          <>
            Vehicle positions <span>·</span> {vehicles.length} vehicles <span>·</span>{" "}
            {vehicles.filter((item) => item.tracker.active).length} trackers live
          </>
        )}
      </div>
      {layer === "heat" ? (
        <div className="map-legend heat-legend">
          <span>
            <span className="heat-swatch low" /> Steady
          </span>
          <span>
            <span className="heat-swatch mid" /> Busy
          </span>
          <span>
            <span className="heat-swatch high" /> Peak surge
          </span>
          <span className="heat-top">
            Top: {heat[0] ? `${heat[0].name} x${heat[0].multiplier.toFixed(2)}` : "No zones"}
          </span>
        </div>
      ) : (
        <div className="map-legend">
          <span>
            <MapPin /> Moving
          </span>
          <span>
            <span className="legend-dot idle" /> Parked
          </span>
          <span>
            <span className="legend-dot shop" /> Workshop
          </span>
          <span className="heat-top">ETA from your saved trip progress</span>
        </div>
      )}
    </div>
  );
}
