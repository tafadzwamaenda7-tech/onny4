import type { LonLat, RoadRoute } from "@/lib/road-route";

export type RoadReportKind = "police" | "traffic" | "closure" | "accident";

export type RoadReport = {
  id: string;
  kind: RoadReportKind;
  area: string;
  detail: string;
  point: LonLat;
  delayMinutes: number;
  driverId: string | null;
  reporterName: string;
  reportedAt: string;
  confirmations: number;
  status: "active" | "cleared";
};

export const roadReportLabels: Record<RoadReportKind, string> = {
  police: "Police roadblock",
  traffic: "Heavy traffic",
  closure: "Road closed",
  accident: "Accident",
};

export const sampleRoadReports: RoadReport[] = [
  {
    id: "ROAD-301",
    kind: "traffic",
    area: "Harare CBD",
    detail: "Slow traffic along Samora Machel Avenue into the CBD.",
    point: { lat: -17.8313, lng: 31.0578 },
    delayMinutes: 12,
    driverId: "DRV-11",
    reporterName: "Casper",
    reportedAt: "8 min ago",
    confirmations: 2,
    status: "active",
  },
  {
    id: "ROAD-302",
    kind: "police",
    area: "Eastlea",
    detail: "Roadblock reported near Second Street Extension. Allow extra time.",
    point: { lat: -17.8235, lng: 31.0668 },
    delayMinutes: 8,
    driverId: "DRV-10",
    reporterName: "Tatanda",
    reportedAt: "18 min ago",
    confirmations: 1,
    status: "active",
  },
  {
    id: "ROAD-303",
    kind: "accident",
    area: "Belgravia",
    detail: "One lane slow after a minor collision. Pass with care.",
    point: { lat: -17.8105, lng: 31.0548 },
    delayMinutes: 6,
    driverId: "DRV-15",
    reporterName: "Adam",
    reportedAt: "31 min ago",
    confirmations: 0,
    status: "active",
  },
];

export function distanceKm(first: LonLat, second: LonLat) {
  const earthRadiusKm = 6371;
  const latDelta = ((second.lat - first.lat) * Math.PI) / 180;
  const lngDelta = ((second.lng - first.lng) * Math.PI) / 180;
  const firstLat = (first.lat * Math.PI) / 180;
  const secondLat = (second.lat * Math.PI) / 180;
  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(firstLat) * Math.cos(secondLat) * Math.sin(lngDelta / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}

function pointToSegmentKm(point: LonLat, start: LonLat, end: LonLat) {
  const xScale = 111.32 * Math.cos((point.lat * Math.PI) / 180);
  const yScale = 110.574;
  const startX = start.lng * xScale;
  const startY = start.lat * yScale;
  const endX = end.lng * xScale;
  const endY = end.lat * yScale;
  const pointX = point.lng * xScale;
  const pointY = point.lat * yScale;
  const dx = endX - startX;
  const dy = endY - startY;
  const lengthSquared = dx * dx + dy * dy;
  const fraction =
    lengthSquared === 0
      ? 0
      : Math.min(1, Math.max(0, ((pointX - startX) * dx + (pointY - startY) * dy) / lengthSquared));
  return Math.hypot(pointX - (startX + fraction * dx), pointY - (startY + fraction * dy));
}

export function reportsAlongRoute(route: RoadRoute, reports: RoadReport[], radiusKm = 0.4) {
  return reports.filter(
    (report) =>
      report.status === "active" &&
      route.geometry.some((point, index) => {
        const next = route.geometry[index + 1];
        return next ? pointToSegmentKm(report.point, point, next) <= radiusKm : false;
      }),
  );
}

export type RouteChoice = {
  route: RoadRoute;
  reports: RoadReport[];
  delayMinutes: number;
  adjustedMinutes: number;
};

export function rankRouteOptions(routes: RoadRoute[], reports: RoadReport[]): RouteChoice[] {
  return routes
    .map((route) => {
      const nearbyReports = reportsAlongRoute(route, reports);
      const delayMinutes = nearbyReports.reduce((total, report) => total + report.delayMinutes, 0);
      return {
        route,
        reports: nearbyReports,
        delayMinutes,
        adjustedMinutes: route.minutes + delayMinutes,
      };
    })
    .sort(
      (first, second) =>
        first.adjustedMinutes - second.adjustedMinutes ||
        first.route.distanceKm - second.route.distanceKm,
    );
}

export type ParkingSpot = {
  id: string;
  name: string;
  point: LonLat;
  distanceKm: number;
  kind: string;
  fee?: string;
  access?: string;
  capacity?: number;
  openingHours?: string;
};

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const parkingEndpoints = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

function parkingKind(tags: Record<string, string>) {
  const mapped = tags["parking"];
  if (mapped === "multi-storey") return "Multi-storey";
  if (mapped === "underground") return "Underground";
  if (mapped === "street_side") return "Street-side";
  if (mapped === "rooftop") return "Rooftop";
  if (mapped === "surface") return "Surface lot";
  return "Mapped parking";
}

export async function fetchNearbyParking(
  origin: LonLat,
  signal?: AbortSignal,
  timeoutMs = 8000,
): Promise<ParkingSpot[]> {
  const query = `[out:json][timeout:25];(node["amenity"="parking"](around:5000,${origin.lat},${origin.lng});way["amenity"="parking"](around:5000,${origin.lat},${origin.lng});relation["amenity"="parking"](around:5000,${origin.lat},${origin.lng}););out center 60;`;
  let lastError = new Error("Parking search is unavailable right now");

  for (const endpoint of parkingEndpoints) {
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams({ data: query }),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!response.ok) {
        lastError = new Error(`Parking service responded ${response.status}`);
        continue;
      }
      const data = (await response.json()) as { elements?: OverpassElement[]; remark?: string };
      if (!data.elements) throw new Error(data.remark ?? "Parking service returned no results");
      return data.elements
        .flatMap((element) => {
          const point = element.center ?? { lat: element.lat, lng: element.lon };
          const lat = point.lat;
          const lng = "lng" in point ? point.lng : point.lon;
          if (
            lat === undefined ||
            lng === undefined ||
            !Number.isFinite(lat) ||
            !Number.isFinite(lng)
          ) {
            return [];
          }
          const tags = element.tags ?? {};
          const capacity = Number(tags["capacity"]);
          return [
            {
              id: `${element.type}-${element.id}`,
              name: tags["name"]?.trim() || "Unnamed parking",
              point: { lat, lng },
              distanceKm: distanceKm(origin, { lat, lng }),
              kind: parkingKind(tags),
              ...(tags["fee"]
                ? {
                    fee:
                      tags["fee"] === "yes" ? "Paid" : tags["fee"] === "no" ? "Free" : tags["fee"],
                  }
                : {}),
              ...(tags["access"] ? { access: tags["access"] } : {}),
              ...(Number.isFinite(capacity) && capacity > 0 ? { capacity } : {}),
              ...(tags["opening_hours"] ? { openingHours: tags["opening_hours"] } : {}),
            },
          ];
        })
        .sort((first, second) => first.distanceKm - second.distanceKm);
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError =
        error instanceof Error && error.name === "TimeoutError"
          ? new Error("Parking service did not respond in time")
          : error instanceof Error
            ? error
            : new Error("Parking search is unavailable right now");
    }
  }

  throw lastError;
}
