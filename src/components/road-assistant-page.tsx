import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  CircleAlert,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  ShieldAlert,
  SquareParking,
  TrafficCone,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDriverState } from "@/components/driver-state";
import { Choice, Field, Notice, OpsHeading, Panel, Tag } from "@/components/ops-ui";
import { TileMap } from "@/components/tile-map";
import {
  distanceKm,
  fetchNearbyParking,
  rankRouteOptions,
  roadReportLabels,
  type ParkingSpot,
  type RoadReport,
  type RoadReportKind,
} from "@/lib/road-assistant";
import {
  fetchRoadRoute,
  fetchRoadRoutes,
  HARARE_CBD,
  pointForPlace,
  routeBounds,
  routePlaceOptions,
  type LonLat,
  type RoadRoute,
} from "@/lib/road-route";

function reportIcon(kind: RoadReportKind) {
  if (kind === "police") return <ShieldAlert />;
  if (kind === "traffic") return <TrafficCone />;
  return <TriangleAlert />;
}

function StateMessage({
  icon,
  title,
  children,
  action,
  live = false,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  live?: boolean;
}) {
  return (
    <div className="empty-state compact" role={live ? "status" : undefined}>
      {icon}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

function routePath(route: RoadRoute, project: (point: LonLat) => { x: number; y: number }) {
  return route.geometry
    .map((point, index) => {
      const screen = project(point);
      return `${index === 0 ? "M" : "L"}${screen.x.toFixed(1)} ${screen.y.toFixed(1)}`;
    })
    .join(" ");
}

function RoadAssistantMap({
  origin,
  originLabel,
  destination,
  destinationLabel,
  routes,
  selectedRoute,
  reports,
  parkingSpots,
  selectedParkingId,
  onParkingSelect,
}: {
  origin: LonLat;
  originLabel: string;
  destination: LonLat | null;
  destinationLabel: string;
  routes: RoadRoute[];
  selectedRoute: RoadRoute | null;
  reports: RoadReport[];
  parkingSpots: ParkingSpot[];
  selectedParkingId: string | null;
  onParkingSelect: (spot: ParkingSpot) => void;
}) {
  const points = [
    origin,
    ...reports.map((report) => report.point),
    ...parkingSpots.map((spot) => spot.point),
    ...routes.flatMap((route) => route.geometry),
    ...(destination ? [destination] : []),
  ];
  const bounds = routeBounds([...points, { lat: origin.lat + 0.006, lng: origin.lng + 0.006 }]);

  return (
    <TileMap
      bounds={bounds}
      className="road-assistant-tiles"
      ariaLabel={`Map from ${originLabel} to ${destinationLabel} with ${reports.length} driver road report${reports.length === 1 ? "" : "s"}${parkingSpots.length ? ` and ${parkingSpots.length} parking place${parkingSpots.length === 1 ? "" : "s"}` : ""}`}
    >
      {(project) => {
        const start = project(origin);
        const end = destination ? project(destination) : null;
        return (
          <>
            <svg className="map-overlay" aria-hidden="true">
              {routes.map((route, index) => (
                <path
                  key={`${route.distanceKm}-${index}`}
                  className={`road-route-line ${route === selectedRoute ? "selected" : ""}`}
                  d={routePath(route, project)}
                />
              ))}
            </svg>

            {reports.map((report) => {
              const position = project(report.point);
              return (
                <span
                  key={report.id}
                  className={`road-alert-marker ${report.kind}`}
                  style={{ left: position.x, top: position.y }}
                  role="img"
                  aria-label={`${roadReportLabels[report.kind]} in ${report.area}`}
                  title={`${roadReportLabels[report.kind]} · ${report.area}`}
                >
                  {reportIcon(report.kind)}
                </span>
              );
            })}

            {parkingSpots.map((spot) => {
              const position = project(spot.point);
              const selected = spot.id === selectedParkingId;
              return (
                <button
                  key={spot.id}
                  type="button"
                  className={`parking-map-marker ${selected ? "selected" : ""}`}
                  style={{ left: position.x, top: position.y }}
                  aria-label={`Route to ${spot.name}`}
                  title={spot.name}
                  onClick={() => onParkingSelect(spot)}
                >
                  <SquareParking />
                  {selected && <span>{spot.name}</span>}
                </button>
              );
            })}

            <span
              className="road-map-end origin"
              style={{ left: start.x, top: start.y }}
              role="img"
              aria-label="Route origin"
            >
              <Navigation />
            </span>
            {end && (
              <span
                className="road-map-end destination"
                style={{ left: end.x, top: end.y }}
                role="img"
                aria-label={`Destination ${destinationLabel}`}
              >
                <MapPin />
                <strong>{destinationLabel}</strong>
              </span>
            )}
          </>
        );
      }}
    </TileMap>
  );
}

function RoadReportDialog({
  currentArea,
  gpsPoint,
  onClose,
}: {
  currentArea: string;
  gpsPoint?: LonLat;
  onClose: (message: string, ok?: boolean) => void;
}) {
  const { reportRoad } = useDriverState();
  const matchingArea = routePlaceOptions.some((option) => option.name === currentArea)
    ? currentArea
    : "Harare CBD";
  const [area, setArea] = useState(gpsPoint ? "Current GPS position" : matchingArea);
  const [kind, setKind] = useState<RoadReportKind>("traffic");
  const [delay, setDelay] = useState("10");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose("")}>
      <DialogContent>
        <DialogTitle>Share a road report</DialogTitle>
        <DialogDescription>
          Tell other drivers what you can see. Only post when it is safe and your vehicle is parked.
        </DialogDescription>
        <form
          className="ops-form"
          onSubmit={(event) => {
            event.preventDefault();
            const point =
              area === "Current GPS position"
                ? gpsPoint
                : routePlaceOptions.find((option) => option.name === area)?.point;
            if (!point) {
              setError("Choose a mapped area or use your GPS position.");
              return;
            }
            const result = reportRoad({
              kind,
              area,
              detail,
              point,
              delayMinutes: Number(delay),
            });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onClose(
              `${roadReportLabels[kind]} shared with the fleet. Route estimates now include it.`,
            );
          }}
        >
          <Field label="What is happening?">
            <Choice
              label="Road report type"
              value={kind}
              onChange={(value) => setKind(value as RoadReportKind)}
              options={Object.entries(roadReportLabels).map(([value, label]) => ({ value, label }))}
            />
          </Field>
          <Field label="Area" hint="GPS gives a precise marker; an area uses its mapped centre.">
            <Choice
              label="Road report area"
              value={area}
              onChange={setArea}
              options={[
                ...(gpsPoint
                  ? [{ value: "Current GPS position", label: "Current GPS position" }]
                  : []),
                ...routePlaceOptions.map((option) => ({ value: option.name, label: option.name })),
              ]}
            />
          </Field>
          <Field label="Estimated delay">
            <Choice
              label="Estimated road delay"
              value={delay}
              onChange={setDelay}
              options={[
                { value: "5", label: "About 5 minutes" },
                { value: "10", label: "About 10 minutes" },
                { value: "15", label: "About 15 minutes" },
                { value: "30", label: "About 30 minutes" },
                { value: "45", label: "More than 30 minutes" },
              ]}
            />
          </Field>
          <Field
            label="Road and helpful detail"
            hint="Optional · do not include personal information."
          >
            <Input
              value={detail}
              maxLength={140}
              placeholder="e.g. Second Street, slow towards CBD"
              onChange={(event) => setDetail(event.target.value)}
            />
          </Field>
          {error && <p className="form-error">{error}</p>}
          <Button type="submit">
            <Plus />
            Share with drivers
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RoadAssistantPage() {
  const {
    drivers,
    actingDriverId,
    vehicles,
    locations,
    assignments,
    roadReports,
    confirmRoadReport,
    clearRoadReport,
  } = useDriverState();
  const driver = drivers.find((item) => item.id === actingDriverId) ?? drivers[0];
  const vehicle = vehicles.find((item) => item.driverId === driver?.id);
  const location = locations.find((item) => item.vehicleId === vehicle?.id);
  const assignment = assignments.find(
    (item) =>
      item.driverId === driver?.id && (item.status === "active" || item.status === "assigned"),
  );
  const assignedPoint = pointForPlace(assignment?.destination);
  const assignedPlace = routePlaceOptions.find(
    (option) =>
      assignment?.destination.toLowerCase().includes(option.name.toLowerCase()) ||
      (assignedPoint &&
        option.point.lat === assignedPoint.lat &&
        option.point.lng === assignedPoint.lng),
  );
  const [tab, setTab] = useState<"routes" | "parking">("routes");
  const [origin, setOrigin] = useState<LonLat>(pointForPlace(location?.area) ?? HARARE_CBD);
  const [originLabel, setOriginLabel] = useState(location?.area ?? "Harare CBD");
  const [destinationName, setDestinationName] = useState(assignedPlace?.name ?? "Harare CBD");
  const destination = pointForPlace(destinationName) ?? HARARE_CBD;
  const [routes, setRoutes] = useState<RoadRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<RoadRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(true);
  const [routeError, setRouteError] = useState("");
  const [routeRefresh, setRouteRefresh] = useState(0);
  const [parkingSpots, setParkingSpots] = useState<ParkingSpot[]>([]);
  const [parkingLoading, setParkingLoading] = useState(false);
  const [parkingError, setParkingError] = useState("");
  const [parkingRefresh, setParkingRefresh] = useState(0);
  const [parkingTarget, setParkingTarget] = useState<ParkingSpot | null>(null);
  const [parkingRoute, setParkingRoute] = useState<RoadRoute | null>(null);
  const [parkingRouteLoading, setParkingRouteLoading] = useState(false);
  const [parkingRouteError, setParkingRouteError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(true);

  const activeReports = roadReports.filter((report) => report.status === "active");
  const routeChoices = rankRouteOptions(routes, activeReports);
  const selectedChoice =
    routeChoices.find((choice) => choice.route === selectedRoute) ?? routeChoices[0];
  const mapDestination = tab === "parking" ? (parkingTarget?.point ?? null) : destination;
  const mapDestinationLabel =
    tab === "parking" ? (parkingTarget?.name ?? "Parking") : destinationName;
  const mapRoutes = tab === "parking" ? (parkingRoute ? [parkingRoute] : []) : routes;
  const mapSelectedRoute = tab === "parking" ? parkingRoute : (selectedChoice?.route ?? null);

  useEffect(() => {
    const controller = new AbortController();
    setRoutes([]);
    setSelectedRoute(null);
    setRouteError("");
    if (distanceKm(origin, destination) < 0.05) {
      setRouteLoading(false);
      setRouteError("You are already at this destination. Choose somewhere else to see routes.");
      return () => controller.abort();
    }
    setRouteLoading(true);
    fetchRoadRoutes(origin, destination, controller.signal)
      .then((nextRoutes) => setRoutes(nextRoutes))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setRouteError(error instanceof Error ? error.message : "Road routes are unavailable");
      })
      .finally(() => {
        if (!controller.signal.aborted) setRouteLoading(false);
      });
    return () => controller.abort();
  }, [origin, destination, routeRefresh]);

  useEffect(() => {
    if (tab !== "parking") return;
    const controller = new AbortController();
    setParkingLoading(true);
    setParkingError("");
    setParkingTarget(null);
    setParkingRoute(null);
    fetchNearbyParking(origin, controller.signal)
      .then((spots) => setParkingSpots(spots))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setParkingSpots([]);
        setParkingError(error instanceof Error ? error.message : "Parking search is unavailable");
      })
      .finally(() => {
        if (!controller.signal.aborted) setParkingLoading(false);
      });
    return () => controller.abort();
  }, [origin, parkingRefresh, tab]);

  useEffect(() => {
    if (!parkingTarget) {
      setParkingRoute(null);
      setParkingRouteError("");
      return;
    }
    const controller = new AbortController();
    setParkingRoute(null);
    setParkingRouteError("");
    setParkingRouteLoading(true);
    fetchRoadRoute(origin, parkingTarget.point, controller.signal)
      .then((route) => setParkingRoute(route))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setParkingRouteError(error instanceof Error ? error.message : "Parking route unavailable");
      })
      .finally(() => {
        if (!controller.signal.aborted) setParkingRouteLoading(false);
      });
    return () => controller.abort();
  }, [origin, parkingTarget]);

  function showNotice(message: string, ok = true) {
    setNotice(message);
    setNoticeOk(ok);
  }

  function useGps() {
    if (!navigator.geolocation) {
      showNotice(
        "This browser does not provide GPS. Your vehicle area is being used instead.",
        false,
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({ lat: position.coords.latitude, lng: position.coords.longitude });
        setOriginLabel("Current GPS position");
        setLocating(false);
        showNotice("GPS position set. Parking and routes now start from your current position.");
      },
      () => {
        setLocating(false);
        showNotice(
          "GPS permission was not available. Your vehicle area is still being used.",
          false,
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
    );
  }

  return (
    <>
      <OpsHeading
        label="Driver road desk"
        title="Roads & parking"
        description={`${driver?.name ?? "Driver"} · routes from ${originLabel} · community road updates and mapped parking.`}
        action={
          <Button onClick={() => setReportOpen(true)}>
            <Plus />
            Report road condition
          </Button>
        }
      />
      {notice && (
        <Notice tone={noticeOk ? "success" : "warn"}>
          {noticeOk ? <Check /> : <CircleAlert />}
          {notice}
        </Notice>
      )}
      <div className="road-page">
        <div className="road-tabs" role="group" aria-label="Road assistant views">
          <button
            type="button"
            aria-pressed={tab === "routes"}
            data-state={tab === "routes" ? "active" : "inactive"}
            className={tab === "routes" ? "active" : ""}
            onClick={() => setTab("routes")}
          >
            <Navigation />
            Routes & reports
            <span>{activeReports.length}</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "parking"}
            data-state={tab === "parking" ? "active" : "inactive"}
            className={tab === "parking" ? "active" : ""}
            onClick={() => setTab("parking")}
          >
            <SquareParking />
            Find parking
          </button>
        </div>

        <section className="road-controls" aria-label="Route settings">
          <div className="road-origin-control">
            <span>Starting from</span>
            <div>
              <strong>{originLabel}</strong>
              <Button variant="outline" size="sm" onClick={useGps} disabled={locating}>
                <LocateFixed />
                {locating ? "Locating…" : "Use GPS"}
              </Button>
            </div>
          </div>
          {tab === "routes" ? (
            <Field label="Destination">
              <Choice
                label="Route destination"
                value={destinationName}
                onChange={setDestinationName}
                options={routePlaceOptions.map((option) => ({
                  value: option.name,
                  label: option.name,
                }))}
              />
            </Field>
          ) : (
            <div className="road-search-radius">
              <span>Parking search</span>
              <strong>Within 5 km</strong> <small>OpenStreetMap places</small>
            </div>
          )}
          <Button
            variant="outline"
            className="road-refresh"
            onClick={() =>
              tab === "routes"
                ? setRouteRefresh((value) => value + 1)
                : setParkingRefresh((value) => value + 1)
            }
            disabled={tab === "routes" ? routeLoading : parkingLoading}
          >
            <RefreshCw />
            Refresh
          </Button>
        </section>

        <div className="road-layout">
          <section className="road-map-panel">
            <RoadAssistantMap
              origin={origin}
              originLabel={originLabel}
              destination={mapDestination}
              destinationLabel={mapDestinationLabel}
              routes={mapRoutes}
              selectedRoute={mapSelectedRoute}
              reports={activeReports}
              parkingSpots={tab === "parking" ? parkingSpots : []}
              selectedParkingId={parkingTarget?.id ?? null}
              onParkingSelect={setParkingTarget}
            />
            <div className="road-map-caption">
              <span>
                <span className="status-dot" />
                {tab === "routes"
                  ? `${activeReports.length} active driver reports`
                  : `${parkingSpots.length} mapped parking places`}
              </span>
              <small>Map data © OpenStreetMap contributors · routing © OSRM</small>
            </div>
          </section>

          {tab === "routes" ? (
            <Panel
              title="Best available routes"
              subtitle="Road time plus delays reported by drivers"
              className="route-options-panel"
            >
              {routeLoading ? (
                <StateMessage icon={<Navigation />} title="Finding routes" live>
                  Checking road routes from your starting point.
                </StateMessage>
              ) : routeError ? (
                <StateMessage
                  icon={<CircleAlert />}
                  title="Routes unavailable"
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setRouteRefresh((value) => value + 1)}
                    >
                      Try again
                    </Button>
                  }
                >
                  {routeError}
                </StateMessage>
              ) : (
                <div className="route-choice-list">
                  {routeChoices.map((choice, index) => (
                    <button
                      key={`${choice.route.distanceKm}-${choice.route.minutes}-${index}`}
                      type="button"
                      className={`route-choice ${choice.route === selectedChoice?.route ? "selected" : ""}`}
                      aria-pressed={choice.route === selectedChoice?.route}
                      onClick={() => setSelectedRoute(choice.route)}
                    >
                      <span className="sr-only">Route {index + 1}.</span>
                      <span className="route-choice-top">
                        <strong>Use this route</strong>
                        {index === 0 ? (
                          <Tag tone="success">Recommended</Tag>
                        ) : (
                          <Tag>Alternative</Tag>
                        )}
                        <strong>{choice.adjustedMinutes} min</strong>
                      </span>
                      <span className="route-choice-facts">
                        <span>{choice.route.distanceKm.toFixed(1)} km</span>
                        <span>{choice.route.minutes} min in normal traffic</span>
                        <span className={choice.reports.length ? "has-reports" : ""}>
                          {choice.reports.length
                            ? `${choice.reports.length} report${choice.reports.length === 1 ? "" : "s"} · +${choice.delayMinutes} min delay`
                            : "No driver reports on this route"}
                        </span>
                      </span>
                      {choice.reports.length > 0 && (
                        <small className="route-choice-report-names">
                          {choice.reports
                            .map((report) => roadReportLabels[report.kind])
                            .join(" · ")}
                        </small>
                      )}
                    </button>
                  ))}
                  {routeChoices.length === 1 && (
                    <p className="route-single-note">One road route is available for this trip.</p>
                  )}
                </div>
              )}
            </Panel>
          ) : (
            <Panel
              title="Nearest mapped parking"
              subtitle="Locations, not live empty-bay counts"
              className="parking-results-panel"
            >
              {parkingLoading ? (
                <StateMessage icon={<SquareParking />} title="Finding parking" live>
                  Checking mapped parking near your starting point.
                </StateMessage>
              ) : parkingError ? (
                <StateMessage
                  icon={<CircleAlert />}
                  title="Parking search unavailable"
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setParkingRefresh((value) => value + 1)}
                    >
                      Try again
                    </Button>
                  }
                >
                  {parkingError}
                </StateMessage>
              ) : parkingSpots.length === 0 ? (
                <StateMessage icon={<SquareParking />} title="No mapped parking nearby">
                  Try your GPS position or choose a different starting point.
                </StateMessage>
              ) : (
                <div className="parking-result-list">
                  {parkingSpots.map((spot) => (
                    <article
                      key={spot.id}
                      className={`parking-result ${parkingTarget?.id === spot.id ? "selected" : ""}`}
                    >
                      <span className="parking-result-icon">
                        <SquareParking />
                      </span>
                      <div className="parking-result-copy">
                        <strong>{spot.name}</strong>{" "}
                        <small>
                          {spot.kind} · {spot.distanceKm.toFixed(1)} km away
                        </small>
                        <span className="parking-result-tags">
                          {spot.fee && <Tag>{spot.fee}</Tag>}
                          {spot.access && <Tag>{spot.access.replaceAll("_", " ")}</Tag>}
                          {spot.capacity && <Tag>{spot.capacity} mapped bays</Tag>}
                        </span>
                        {parkingTarget?.id === spot.id && parkingRoute && (
                          <small className="parking-route-fact">
                            Route: {parkingRoute.minutes} min · {parkingRoute.distanceKm.toFixed(1)}{" "}
                            km by road
                          </small>
                        )}
                      </div>
                      <Button
                        variant={parkingTarget?.id === spot.id ? "default" : "outline"}
                        size="sm"
                        aria-label={`Route here to ${spot.name}`}
                        onClick={() => setParkingTarget(spot)}
                        disabled={parkingRouteLoading && parkingTarget?.id === spot.id}
                      >
                        <Navigation />
                        {parkingRouteLoading && parkingTarget?.id === spot.id
                          ? "Routing…"
                          : "Route here"}
                      </Button>
                      {parkingTarget?.id === spot.id && parkingRouteError && (
                        <p className="form-error">{parkingRouteError}</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </Panel>
          )}
        </div>

        {tab === "routes" ? (
          <Panel
            title="Driver reports"
            subtitle="Confirm what is still there or mark a road clear"
            action={<Tag tone="warn">Community reported</Tag>}
          >
            <div className="road-report-list">
              {activeReports.map((report) => (
                <article className="road-report-row" key={report.id}>
                  <span className={`road-report-icon ${report.kind}`}>
                    {reportIcon(report.kind)}
                  </span>
                  <div className="road-report-copy">
                    <span>
                      <strong>{roadReportLabels[report.kind]}</strong>
                      <Tag tone={report.kind === "traffic" ? "warn" : "danger"}>
                        +{report.delayMinutes} min
                      </Tag>
                    </span>
                    <p>{report.detail}</p>
                    <small>
                      {report.area} · {report.reporterName} · {report.reportedAt}
                      {report.confirmations
                        ? ` · ${report.confirmations} confirmation${report.confirmations === 1 ? "" : "s"}`
                        : ""}
                    </small>
                  </div>
                  <div className="road-report-actions">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const result = confirmRoadReport(report.id);
                        showNotice(
                          result.ok
                            ? `${roadReportLabels[report.kind]} confirmed as still there.`
                            : result.error,
                          result.ok,
                        );
                      }}
                    >
                      <Check />
                      Still there
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const result = clearRoadReport(report.id);
                        showNotice(
                          result.ok
                            ? `${report.area} marked clear. It no longer affects route suggestions.`
                            : result.error,
                          result.ok,
                        );
                      }}
                    >
                      Road clear
                    </Button>
                  </div>
                </article>
              ))}
              {activeReports.length === 0 && (
                <StateMessage icon={<Check />} title="No active road reports">
                  Share a condition when you are parked and it is safe.
                </StateMessage>
              )}
            </div>
            <p className="road-safety-note">
              <ShieldAlert />
              Driver reports are unverified updates, not official police or emergency information.
              Route times are estimates.
            </p>
          </Panel>
        ) : (
          <div className="parking-availability-note">
            <SquareParking />
            <div>
              <strong>Check signs before leaving your vehicle</strong>
              <p>
                OpenStreetMap lists parking locations and mapped fees or access. It cannot confirm
                that a bay is free now.
              </p>
            </div>
          </div>
        )}

        {reportOpen && (
          <RoadReportDialog
            currentArea={originLabel}
            {...(originLabel === "Current GPS position" ? { gpsPoint: origin } : {})}
            onClose={(message, ok = true) => {
              setReportOpen(false);
              if (message) showNotice(message, ok);
            }}
          />
        )}
      </div>
    </>
  );
}
