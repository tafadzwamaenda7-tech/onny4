import type { RideOffer, SurgeZone } from "@/lib/rides";
import type { LonLat } from "@/lib/road-route";

/**
 * Demand heat for the fleet map. Every value is derived from local sample
 * data: surge zones carry the live multiplier, and past ride pickups add
 * weight to the zone they started in. No network call and no model call.
 */
export type HeatSpot = {
  id: string;
  name: string;
  point: LonLat;
  demand: SurgeZone["demand"];
  multiplier: number;
  rides: number;
  /** 0–1, relative to the strongest zone. */
  weight: number;
};

function zoneForRide(ride: RideOffer, zones: readonly SurgeZone[]) {
  const text = `${ride.pickup} ${ride.pickupDetail}`.toLowerCase();
  return zones.find((zone) => text.includes(zone.name.toLowerCase()));
}

export function demandHeatSpots(
  zones: readonly SurgeZone[],
  rides: readonly RideOffer[],
): HeatSpot[] {
  if (zones.length === 0) return [];

  const counts = new Map<string, number>();
  for (const ride of rides) {
    const zone = zoneForRide(ride, zones);
    if (zone) counts.set(zone.id, (counts.get(zone.id) ?? 0) + 1);
  }

  const scored = zones.map((zone) => {
    const zoneRides = counts.get(zone.id) ?? 0;
    return {
      id: zone.id,
      name: zone.name,
      point: { lat: zone.lat, lng: zone.lng },
      demand: zone.demand,
      multiplier: zone.multiplier,
      rides: zoneRides,
      score: zone.multiplier + zoneRides * 0.12,
    };
  });

  const max = Math.max(...scored.map((zone) => zone.score));
  return scored
    .map(({ score, ...zone }) => ({
      ...zone,
      weight: max === 0 ? 0 : Math.min(1, Math.max(0.35, score / max)),
    }))
    .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
}
