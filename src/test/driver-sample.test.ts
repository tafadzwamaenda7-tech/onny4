import { describe, expect, it } from "vitest";
import {
  bastiReply,
  driverActivity,
  findDestination,
  findLongHaulDestination,
  sampleDrivers,
  sampleTrips,
  tripCsv,
  tripSummary,
  tripsForPeriod,
} from "@/lib/driver-sample";

describe("fleet activity", () => {
  it("totals the selected records", () => {
    expect(tripSummary(tripsForPeriod("Today")).fare).toBe(0);
    expect(tripSummary(tripsForPeriod("Yesterday")).fare).toBe(19.5);
    expect(tripSummary(sampleTrips).count).toBe(3);
  });

  it("exports the selected records", () => {
    expect(tripCsv(tripsForPeriod("Today"), sampleDrivers).split("\n")).toHaveLength(1);
    expect(tripCsv(sampleTrips, sampleDrivers)).toContain(
      "TD-1043,Tatanda,Avondale,Borrowdale,16:42,8.2,6.50,Wallet",
    );
  });

  it("attributes fleet trips to linked driver sub-accounts", () => {
    expect(driverActivity("DRV-10")).toEqual({ trips: 2, fare: 11.5 });
    expect(driverActivity("DRV-12")).toEqual({ trips: 0, fare: 0 });
  });

  it("resolves only supported destinations", () => {
    expect(findDestination(" borrowdale ")?.distance).toBe(12.8);
    expect(findDestination("Unknown")).toBeUndefined();
    expect(findDestination("Eastlea")?.path).not.toBe(findDestination("Avondale")?.path);
  });

  it("resolves long-haul hire destinations", () => {
    expect(findLongHaulDestination("Bulawayo")?.distance).toBe(439);
    expect(findLongHaulDestination("  kariba ")?.minutes).toBe(260);
    expect(findLongHaulDestination("Avondale")).toBeUndefined();
    expect(findLongHaulDestination(undefined)).toBeUndefined();
  });

  it("answers with fleet status across linked drivers", () => {
    expect(bastiReply("status", "Tafadzwa", sampleDrivers)).toContain("7 of 10 drivers are online");
    expect(bastiReply("my drivers", "Tafadzwa", sampleDrivers)).toContain(
      "10 driver accounts are linked",
    );
  });

  it("answers each suggested question with a rule-based reply", () => {
    const suggestions = [
      "My trip",
      "Cash to hand in",
      "Vehicle alerts",
      "Cash not banked",
      "Settlements",
      "Expenses",
      "Upcoming hires",
      "Clients",
      "Pipeline value",
      "Waiting threads",
      "Drivers online",
      "Cash follow-ups",
      "Open faults",
      "Service due",
      "Parts fitted",
      "My drivers",
      "Compliance alerts",
    ];
    for (const question of suggestions) {
      const answer = bastiReply(question, "Tafadzwa", sampleDrivers);
      expect(answer, question).not.toBe("Ask about drivers, cash, hires or support.");
    }
    expect(bastiReply("open faults", "Tafadzwa", sampleDrivers)).toContain("Maintenance");
    expect(bastiReply("expenses", "Tafadzwa", sampleDrivers)).toContain("Expenses");
    expect(bastiReply("cash not banked", "Tafadzwa", sampleDrivers)).toContain("Money");
  });
});
