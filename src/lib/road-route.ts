export type LonLat = { lat: number; lng: number };

export type RoadRoute = {
  distanceKm: number;
  minutes: number;
  averageKmh: number;
  geometry: LonLat[];
};

export const HARARE_CBD: LonLat = { lat: -17.8292, lng: 31.0522 };

export const routePlaceOptions: { name: string; point: LonLat }[] = [
  { name: "Harare CBD", point: HARARE_CBD },
  { name: "Avondale", point: { lat: -17.7989, lng: 31.0389 } },
  { name: "Belgravia", point: { lat: -17.8092, lng: 31.0556 } },
  { name: "Borrowdale", point: { lat: -17.7523, lng: 31.0889 } },
  { name: "Eastlea", point: { lat: -17.8203, lng: 31.0719 } },
  { name: "Graniteside", point: { lat: -17.8412, lng: 31.071 } },
  { name: "Mount Pleasant", point: { lat: -17.765, lng: 31.045 } },
  { name: "Waterfalls", point: { lat: -17.8897, lng: 31.0489 } },
  { name: "Bulawayo", point: { lat: -20.1325, lng: 28.6265 } },
  { name: "Kariba", point: { lat: -16.5167, lng: 28.8 } },
  { name: "Victoria Falls", point: { lat: -17.9333, lng: 25.8333 } },
];

// Approximate suburb and city centres used to ask OSRM for a real road route.
const placePoints: { match: string; point: LonLat }[] = [
  { match: "kaguvi", point: { lat: -17.8412, lng: 31.071 } },
  { match: "graniteside", point: { lat: -17.8412, lng: 31.071 } },
  { match: "mount pleasant", point: { lat: -17.765, lng: 31.045 } },
  { match: "borrowdale", point: { lat: -17.7523, lng: 31.0889 } },
  { match: "avondale", point: { lat: -17.7989, lng: 31.0389 } },
  { match: "belgravia", point: { lat: -17.8092, lng: 31.0556 } },
  { match: "waterfalls", point: { lat: -17.8897, lng: 31.0489 } },
  { match: "eastlea", point: { lat: -17.8203, lng: 31.0719 } },
  { match: "bulawayo", point: { lat: -20.1325, lng: 28.6265 } },
  { match: "kariba", point: { lat: -16.5167, lng: 28.8 } },
  { match: "victoria falls", point: { lat: -17.9333, lng: 25.8333 } },
  { match: "harare cbd", point: { lat: -17.8292, lng: 31.0522 } },
  { match: "cbd", point: { lat: -17.8292, lng: 31.0522 } },
];

export function pointForPlace(name: string | undefined): LonLat | undefined {
  const key = (name ?? "").trim().toLowerCase();
  if (!key) return undefined;
  return placePoints.find((place) => key.includes(place.match))?.point;
}

// The public OSRM routing service can be rate-limited or temporarily unavailable,
// so a second mirror is tried before reporting the route as unavailable.
const routeEndpoints = [
  "https://router.project-osrm.org",
  "https://routing.openstreetmap.de/routed-car",
];

export async function fetchRoadRoutes(
  origin: LonLat,
  destination: LonLat,
  signal?: AbortSignal,
  timeoutMs = 6500,
): Promise<RoadRoute[]> {
  const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  let lastError: Error = new Error("No road route available for this trip");

  for (const endpoint of routeEndpoints) {
    const url = `${endpoint}/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=3`;
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(url, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!response.ok) {
        lastError = new Error(`Route service responded ${response.status}`);
        continue;
      }
      const data = (await response.json()) as {
        code?: string;
        routes?: {
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: [number, number][] };
        }[];
      };
      const routes = (data.routes ?? []).flatMap((route) => {
        if (!route.distance || !route.duration) return [];
        const distanceKm = route.distance / 1000;
        const geometry = (route.geometry?.coordinates ?? [])
          .filter((pair) => pair.length === 2)
          .map(([lng, lat]) => ({ lat, lng }));
        return [
          {
            distanceKm,
            minutes: Math.max(1, Math.round(route.duration! / 60)),
            averageKmh: Math.round(distanceKm / (route.duration! / 3600)),
            geometry,
          },
        ];
      });
      if (data.code !== "Ok" || routes.length === 0) {
        lastError = new Error("No road route available for this trip");
        continue;
      }
      return routes;
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError =
        error instanceof Error && error.name === "TimeoutError"
          ? new Error("Route service did not respond in time")
          : error instanceof Error
            ? error
            : new Error("Route service unavailable");
    }
  }

  throw lastError;
}

export async function fetchRoadRoute(
  origin: LonLat,
  destination: LonLat,
  signal?: AbortSignal,
  timeoutMs = 6500,
): Promise<RoadRoute> {
  const routes = await fetchRoadRoutes(origin, destination, signal, timeoutMs);
  return routes[0]!;
}

/** Great-circle distance in km between two coordinates. */
export function distanceKm(a: LonLat, b: LonLat) {
  const radius = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type TripEstimate = {
  distanceKm: number;
  minutes: number;
  kmLeft: number;
  etaMinutes: number;
};

// Roads rarely run straight between Harare suburbs, and the fleet averages
// city speed rather than open-road speed. These constants make the map ETA
// deterministic and available even when the routing service is offline.
const ROAD_DISTANCE_FACTOR = 1.32;
const AVERAGE_CITY_KMH = 28;

export function estimateTrip(origin: LonLat, destination: LonLat, progress: number): TripEstimate {
  const straight = distanceKm(origin, destination);
  const distance = Math.max(0.3, straight * ROAD_DISTANCE_FACTOR);
  const minutes = Math.max(1, Math.round((distance / AVERAGE_CITY_KMH) * 60));
  const remaining = 1 - Math.min(1, Math.max(0, progress));
  return {
    distanceKm: distance,
    minutes,
    kmLeft: Math.max(0, distance * remaining),
    etaMinutes: Math.max(0, Math.ceil(minutes * remaining)),
  };
}

export function routeBounds(points: LonLat[]): [LonLat, LonLat] {
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  return [
    { lat: Math.min(...lats), lng: Math.min(...lngs) },
    { lat: Math.max(...lats), lng: Math.max(...lngs) },
  ];
}

// Interpolates a position by distance travelled along the road geometry.
export function routePosition(points: LonLat[], fraction: number): LonLat | undefined {
  if (points.length === 0) return undefined;
  if (points.length === 1) return points[0];
  const clamped = Math.min(1, Math.max(0, fraction));
  const segments: number[] = [];
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]!;
    const end = points[index]!;
    const midLat = ((start.lat + end.lat) / 2) * (Math.PI / 180);
    const length = Math.hypot((end.lng - start.lng) * Math.cos(midLat), end.lat - start.lat);
    segments.push(length);
    total += length;
  }
  let remaining = total * clamped;
  for (let index = 0; index < segments.length; index += 1) {
    const length = segments[index]!;
    if (remaining <= length || index === segments.length - 1) {
      const start = points[index]!;
      const end = points[index + 1] ?? start;
      const ratio = length === 0 ? 0 : Math.min(1, remaining / length);
      return {
        lat: start.lat + (end.lat - start.lat) * ratio,
        lng: start.lng + (end.lng - start.lng) * ratio,
      };
    }
    remaining -= length;
  }
  return points[points.length - 1];
}
