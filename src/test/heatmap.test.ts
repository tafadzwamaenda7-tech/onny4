import { describe, expect, it } from "vitest";

import { demandHeatSpots } from "@/lib/heatmap";
import { sampleRideOffers, sampleSurgeZones, type RideOffer } from "@/lib/rides";
import { distanceKm, estimateTrip, HARARE_CBD } from "@/lib/road-route";

describe("demand heat", () => {
  it("ranks every surge zone and keeps multipliers intact", () => {
    const spots = demandHeatSpots(sampleSurgeZones, sampleRideOffers);
    expect(spots).toHaveLength(sampleSurgeZones.length);
    expect(spots[0]?.name).toBe("CBD");
    expect(spots[0]?.multiplier).toBe(1.8);
    for (const spot of spots) {
      expect(spot.weight).toBeGreaterThanOrEqual(0.35);
      expect(spot.weight).toBeLessThanOrEqual(1);
    }
  });

  it("counts pickups that name a zone", () => {
    const ride: RideOffer = {
      ...sampleRideOffers[0]!,
      id: "OFF-HEAT",
      pickup: "Borrowdale · Sam Levy's Village",
      pickupDetail: "Main gate",
    };
    const spots = demandHeatSpots(sampleSurgeZones, [ride]);
    const borrowdale = spots.find((spot) => spot.name === "Borrowdale");
    expect(borrowdale?.rides).toBe(1);
  });

  it("returns nothing without zones", () => {
    expect(demandHeatSpots([], sampleRideOffers)).toEqual([]);
  });
});

describe("trip estimates", () => {
  const avondale = { lat: -17.8005, lng: 31.0385 };

  it("counts down as progress advances", () => {
    const start = estimateTrip(HARARE_CBD, avondale, 0);
    const half = estimateTrip(HARARE_CBD, avondale, 0.5);
    const done = estimateTrip(HARARE_CBD, avondale, 1);
    expect(start.etaMinutes).toBeGreaterThan(0);
    expect(half.etaMinutes).toBeLessThanOrEqual(start.etaMinutes);
    expect(done.etaMinutes).toBe(0);
    expect(done.kmLeft).toBe(0);
  });

  it("clamps progress outside 0–1", () => {
    const negative = estimateTrip(HARARE_CBD, avondale, -2);
    const over = estimateTrip(HARARE_CBD, avondale, 4);
    expect(negative.kmLeft).toBe(estimateTrip(HARARE_CBD, avondale, 0).kmLeft);
    expect(over.kmLeft).toBe(0);
  });

  it("measures distance in kilometres", () => {
    expect(distanceKm(HARARE_CBD, avondale)).toBeGreaterThan(1);
    expect(distanceKm(HARARE_CBD, HARARE_CBD)).toBe(0);
  });
});
