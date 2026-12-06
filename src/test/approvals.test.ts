import { describe, expect, it } from "vitest";

import {
  awaitingTier2,
  needsTier2,
  policyLabel,
  signatureMatches,
  tier2Summary,
} from "@/lib/approvals";
import type { CashRecord } from "@/lib/fleet-sample";

const base: CashRecord = {
  id: "CASH-T1",
  driverId: "DRV-10",
  date: "2026-11-13",
  amount: 64.5,
  source: "Cash fares",
  status: "pending",
  reference: "Cash fares · 13 Nov",
  recordedBy: "Driver · 06:10",
};

describe("approval policy", () => {
  it("requires Tier-2 at or above the threshold", () => {
    const policy = { tier2Threshold: 50, signatureRequired: true };
    expect(needsTier2(policy, 49.99)).toBe(false);
    expect(needsTier2(policy, 50)).toBe(true);
    expect(needsTier2(policy, 64.5)).toBe(true);
  });

  it("banks on the first count when signatures are off", () => {
    expect(needsTier2({ tier2Threshold: 0, signatureRequired: false }, 500)).toBe(false);
  });

  it("treats a zero threshold as every hand-in", () => {
    expect(needsTier2({ tier2Threshold: 0, signatureRequired: true }, 1)).toBe(true);
  });

  it("matches a typed signature ignoring case and spacing", () => {
    expect(signatureMatches("  nyasha   dube ", "Nyasha Dube")).toBe(true);
    expect(signatureMatches("Nyasha", "Nyasha Dube")).toBe(false);
  });

  it("queues counted hand-ins until the second signature lands", () => {
    const counted: CashRecord = {
      ...base,
      tier2Required: true,
      firstApprovedBy: "Tendai Moyo",
    };
    expect(awaitingTier2(counted)).toBe(true);
    expect(tier2Summary([counted]).count).toBe(1);
    expect(tier2Summary([counted]).total).toBe(64.5);

    const signed: CashRecord = {
      ...counted,
      secondApprovedBy: "Nyasha Dube",
      signature: "Nyasha Dube",
    };
    expect(awaitingTier2(signed)).toBe(false);
    expect(tier2Summary([signed]).count).toBe(0);
  });

  it("never queues banked cash", () => {
    expect(awaitingTier2({ ...base, status: "banked", tier2Required: true })).toBe(false);
  });

  it("describes the active policy", () => {
    expect(policyLabel({ tier2Threshold: 50, signatureRequired: true })).toContain("$50.00");
    expect(policyLabel({ tier2Threshold: 50, signatureRequired: false })).toBe(
      "Single approval on every hand-in",
    );
  });
});
