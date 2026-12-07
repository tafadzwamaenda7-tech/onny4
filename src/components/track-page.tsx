import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronRight,
  MessageCircle,
  Navigation,
  Phone,
  Play,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { canOpenRoute, DriverShell } from "@/components/driver-shell";
import { useDriverState } from "@/components/driver-state";
import { Notice, Tag, TrackMap } from "@/components/ops-ui";
import { initialsOf } from "@/lib/chat-sample";
import { destinations, findLongHaulDestination } from "@/lib/driver-sample";
import { can } from "@/lib/permissions";
import { fetchRoadRoute, estimateTrip, pointForPlace, type RoadRoute } from "@/lib/road-route";
import { trackingHome, type TrackingHome } from "@/lib/workflow-links";

const trackingHomeLabel: Record<TrackingHome, string> = {
  "/dispatch": "Open dispatch",
  "/fleet": "Open fleet",
  "/support": "Open support desk",
  "/sales": "Open hire pipeline",
  "/accounting": "Open banking desk",
  "/driver": "Open my day",
};

function plateSlug(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "");
}

export function TrackPage({ vehicleId }: { vehicleId: string }) {
  const { vehicles, drivers, locations, assignments, startAssignment, activeRole, tripProgress } =
    useDriverState();
  const home = trackingHome(activeRole);
  const homeLabel = trackingHomeLabel[home];
  const canOpenVehicle = can(activeRole, "fleet.manage");
  const canStartTrip = can(activeRole, "dispatch.trip");
  const canSeeRoads = can(activeRole, "faults.report") && canOpenRoute(activeRole, "/driver/roads");
  // Links may use either the internal vehicle id (VH-10) or a plate slug (AGZ-2073).
  const vehicle =
    vehicles.find((item) => item.id === vehicleId) ??
    vehicles.find((item) => plateSlug(item.plate) === plateSlug(vehicleId));
  const resolvedId = vehicle?.id ?? vehicleId;
  const [startError, setStartError] = useState("");
  const [roadRoute, setRoadRoute] = useState<RoadRoute | null>(null);
  const [routeError, setRouteError] = useState("");

  const driver = vehicle?.driverId
    ? drivers.find((item) => item.id === vehicle.driverId)
    : undefined;
  const activeAssignment = assignments.find(
    (item) => item.vehicleId === resolvedId && item.status === "active",
  );
  // The provider advances live trips so the car keeps moving across pages.
  const progress = activeAssignment
    ? Math.min(0.97, Math.max(0, tripProgress[activeAssignment.id] ?? 0.24))
    : 0;
  const scheduledAssignment = assignments.find(
    (item) => item.vehicleId === resolvedId && item.status === "assigned",
  );
  const live = Boolean(vehicle && driver && vehicle.status !== "workshop" && activeAssignment);
  const mode: "live" | "workshop" | "scheduled" | "parked" =
    vehicle?.status === "workshop"
      ? "workshop"
      : live
        ? "live"
        : scheduledAssignment
          ? "scheduled"
          : "parked";

  const location = locations.find((item) => item.vehicleId === resolvedId);
  const areaName = location?.area.toLowerCase() ?? "";
  const awayFromArea = destinations.filter((item) => !areaName.includes(item.name.toLowerCase()));
  const destination =
    findLongHaulDestination(activeAssignment?.destination) ??
    destinations.find(
      (item) =>
        activeAssignment?.destination.toLowerCase().includes(item.name.toLowerCase()) &&
        !areaName.includes(item.name.toLowerCase()),
    ) ??
    awayFromArea[1] ??
    awayFromArea[0] ??
    destinations[1]!;

  useEffect(() => {
    if (!live) {
      setRoadRoute(null);
      setRouteError("");
      return;
    }
    const origin = pointForPlace(location?.area);
    const target = pointForPlace(destination.name);
    if (!origin || !target) {
      setRoadRoute(null);
      setRouteError("No map coordinates for this route.");
      return;
    }
    const controller = new AbortController();
    setRoadRoute(null);
    setRouteError("");
    fetchRoadRoute(origin, target, controller.signal)
      .then((route) => setRoadRoute(route))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setRoadRoute(null);
        setRouteError(error instanceof Error ? error.message : "Live route unavailable");
      });
    return () => controller.abort();
  }, [live, location?.area, destination.name]);

  if (!vehicle) {
    return (
      <DriverShell>
        <div className="empty-state">
          <Navigation />
          <h3>Vehicle not in this workspace</h3>
          <p>
            {vehicleId} is not linked to this fleet. Return to your workspace to choose a vehicle.
          </p>
          <Button asChild>
            <Link to={home}>{homeLabel}</Link>
          </Button>
        </div>
      </DriverShell>
    );
  }

  const remaining = 1 - progress;
  const originPoint = pointForPlace(location?.area);
  const destinationPoint = pointForPlace(destination.name);
  // Keep an ETA on screen even when the routing service is blocked or offline.
  const fallback =
    originPoint && destinationPoint ? estimateTrip(originPoint, destinationPoint, progress) : null;
  const etaMinutes = roadRoute
    ? Math.max(1, Math.ceil(roadRoute.minutes * remaining))
    : (fallback?.etaMinutes ?? null);
  const kmLeft = roadRoute
    ? Math.max(0.1, roadRoute.distanceKm * remaining)
    : (fallback?.kmLeft ?? null);
  const estimatedOnly = !roadRoute && fallback !== null;
  const arriving = etaMinutes !== null && etaMinutes <= 2;

  return (
    <DriverShell>
      <div className="track-screen">
        <TrackMap
          vehicleId={vehicle.id}
          destination={destination}
          progress={progress}
          live={live}
          route={roadRoute}
        />

        <div className="track-top">
          <Link to={home} className="track-back" aria-label={`Back to ${homeLabel.toLowerCase()}`}>
            <ArrowLeft />
          </Link>
          <span className="track-live">
            <span className="pulse-dot" />
            {vehicle.plate} ·{" "}
            {mode === "live"
              ? "live"
              : mode === "workshop"
                ? "workshop"
                : mode === "scheduled"
                  ? "scheduled"
                  : "parked"}
          </span>
        </div>

        <div className="track-sheet">
          {live ? (
            <>
              <div className="track-eta-row">
                <span className="track-eta">
                  <small>{arriving ? "Arriving" : "ETA"}</small>
                  <strong>
                    {etaMinutes ?? "…"}
                    {etaMinutes !== null && <span> min</span>}
                  </strong>
                </span>
                <span className="track-now">
                  {roadRoute ? (
                    <Tag tone={arriving ? "warn" : "success"}>
                      {arriving ? "Arriving now" : "On the way"}
                    </Tag>
                  ) : estimatedOnly ? (
                    <Tag tone="warn">Estimated</Tag>
                  ) : (
                    <Tag tone="warn">Finding route</Tag>
                  )}
                  <strong>{vehicle.plate}</strong>{" "}
                  <small>
                    {vehicle.id}
                    {kmLeft !== null ? ` · ${kmLeft.toFixed(1)} km left` : ""}
                    {roadRoute
                      ? ` · ${roadRoute.averageKmh} km/h avg`
                      : estimatedOnly && fallback
                        ? ` · ~${fallback.minutes} min drive`
                        : ""}
                  </small>
                </span>
              </div>

              <div
                className="track-progress"
                role="progressbar"
                aria-label="Journey progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
              >
                <span style={{ width: `${progress * 100}%` }} />
              </div>

              {routeError && (
                <Notice tone="warn">
                  <TriangleAlert />
                  {routeError}
                  {estimatedOnly ? " · using a straight-line estimate instead." : ""}
                </Notice>
              )}

              <p className="sr-only">
                Map pins: {vehicle.plate} at {location?.area ?? "Harare CBD"}, heading to{" "}
                {destination.name}.
              </p>
              <div className="track-route">
                <span className="track-pin" />
                <span className="track-route-copy">
                  <strong>{location?.area ?? "Harare CBD"}</strong>{" "}
                  <small>Last ping {location?.updated ?? "sample"}</small>
                </span>
                <ChevronRight />
                <span className="track-route-copy end">
                  <strong>{destination.name}</strong>{" "}
                  <small>
                    {roadRoute
                      ? `${roadRoute.distanceKm.toFixed(1)} km · ${roadRoute.minutes} min by road`
                      : fallback
                        ? `${fallback.distanceKm.toFixed(1)} km · ~${fallback.minutes} min est.`
                        : `${destination.distance} km · ${destination.minutes} min sample route`}
                  </small>
                </span>
              </div>
              {canSeeRoads && (
                <Button variant="outline" size="sm" className="track-road-link" asChild>
                  <Link to="/driver/roads">
                    <TriangleAlert />
                    Road reports & alternative routes
                    <ChevronRight />
                  </Link>
                </Button>
              )}
            </>
          ) : (
            <>
              <div className="track-eta-row">
                <span className="track-eta">
                  <small>Status</small>
                  <strong className="track-status">
                    {mode === "workshop" ? "Shop" : mode === "scheduled" ? "Booked" : "Parked"}
                  </strong>
                </span>
                <span className="track-now">
                  <Tag
                    tone={
                      mode === "workshop" ? "danger" : mode === "scheduled" ? "accent" : "neutral"
                    }
                  >
                    {mode === "workshop"
                      ? "In workshop"
                      : mode === "scheduled"
                        ? "Scheduled trip"
                        : "No active trip"}
                  </Tag>
                  <strong>{vehicle.plate}</strong>{" "}
                  <small>
                    {vehicle.id} · {location?.area ?? "Location pending"} ·{" "}
                    {location?.updated ?? "sample"}
                  </small>
                </span>
              </div>

              <p className="sr-only">
                Map pin: {vehicle.plate} at{" "}
                {mode === "scheduled"
                  ? (scheduledAssignment?.destination ?? "Fleet base")
                  : (location?.area ?? "Fleet base")}
                .
              </p>
              <div className="track-route">
                <span className="track-pin" />
                <span className="track-route-copy">
                  <strong>
                    {mode === "scheduled"
                      ? scheduledAssignment?.destination
                      : (location?.area ?? "Fleet base")}
                  </strong>{" "}
                  <small>
                    {mode === "scheduled"
                      ? `Starts ${scheduledAssignment?.startedAt ?? "when dispatched"}`
                      : mode === "workshop"
                        ? "Vehicle withdrawn from service"
                        : "Vehicle idle · no driver on a trip"}
                  </small>
                </span>
                {mode === "scheduled" && (
                  <>
                    <ChevronRight />
                    <span className="track-route-copy end">
                      <strong>
                        {scheduledAssignment?.kind === "Hire" ? "Booked hire" : "Street shift"}
                      </strong>{" "}
                      <small>
                        {scheduledAssignment?.days}{" "}
                        {scheduledAssignment?.days === 1 ? "day" : "days"}
                      </small>
                    </span>
                  </>
                )}
              </div>

              {startError && (
                <Notice tone="warn">
                  <TriangleAlert />
                  {startError}
                </Notice>
              )}

              <div className="track-actions">
                {mode === "scheduled" && scheduledAssignment && canStartTrip ? (
                  <Button
                    onClick={() => {
                      const result = startAssignment(scheduledAssignment.id);
                      setStartError(result.ok ? "" : result.error);
                    }}
                  >
                    <Play />
                    Start trip
                  </Button>
                ) : canOpenVehicle ? (
                  <Button variant="outline" asChild>
                    <Link to="/fleet/$vehicleId" params={{ vehicleId: vehicle.id }}>
                      Open vehicle file
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" asChild>
                    <Link to={home}>{homeLabel}</Link>
                  </Button>
                )}
                <Button variant="ghost" asChild>
                  <Link to={home}>{home === "/dispatch" ? "Dispatch" : homeLabel}</Link>
                </Button>
              </div>
            </>
          )}

          <div className="track-driver">
            {driver ? (
              <>
                <span className="avatar">{initialsOf(driver.name)}</span>
                <span className="track-driver-copy">
                  <strong>{driver.name}</strong>{" "}
                  <small>
                    {driver.phone} ·{" "}
                    {driver.rating ? `${driver.rating.toFixed(1)} ★` : "New driver"}
                  </small>
                </span>
                <Tag tone={vehicle.tracker.active ? "success" : "warn"}>
                  {vehicle.tracker.active ? "Tracker live" : "Tracker offline"}
                </Tag>
                <Button size="icon" variant="outline" asChild>
                  <Link
                    to="/chat/$contactId"
                    params={{ contactId: driver.id }}
                    aria-label={`Message ${driver.name}`}
                  >
                    <MessageCircle />
                  </Link>
                </Button>
                <Button size="icon" asChild>
                  <a href={`tel:${driver.phone}`} aria-label={`Call ${driver.name}`}>
                    <Phone />
                  </a>
                </Button>
              </>
            ) : (
              <span className="track-driver-copy">
                <strong>No driver linked</strong>{" "}
                <small>This vehicle is idle or in the workshop.</small>
              </span>
            )}
          </div>

          <p className="track-sample">
            <ShieldCheck />
            {live
              ? roadRoute
                ? "ETA and distance from the live road route · map © OpenStreetMap."
                : estimatedOnly
                  ? "Live roads are unavailable · ETA is a straight-line estimate that still counts down."
                  : "Fetching the live road route · ETA appears when it responds."
              : mode === "scheduled"
                ? "Scheduled trip · ETA appears when you start it."
                : "Stationary vehicle · no ETA."}
          </p>
        </div>
      </div>
    </DriverShell>
  );
}
