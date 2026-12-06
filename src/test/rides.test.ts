import { describe, expect, it } from "vitest";
import { SAMPLE_TODAY } from "@/lib/fleet-sample";
import {
  driverBalance,
  instantPayFee,
  rideCommission,
  rideGross,
  rideNet,
  roundMoney,
  sampleRideOffers,
  verificationProgress,
  type CashoutRequest,
} from "@/lib/rides";

describe("ride money", () => {
  it("rounds fares, commission, and driver net consistently", () => {
    const ride = { fare: 9.5, surge: 1.5 };
    expect(rideGross(ride)).toBe(14.25);
    expect(rideCommission(ride)).toBe(2.57);
    expect(rideNet(ride)).toBe(11.68);
  });

  it("reserves the requested cashout amount without charging the fee twice", () => {
    const base = driverBalance(sampleRideOffers, [], "DRV-10");
    expect(base.balance).toBe(12.44);

    const paid: CashoutRequest = {
      id: "PAY-98",
      driverId: "DRV-10",
      amount: 6,
      fee: 0.5,
      method: "EcoCash",
      requestedOn: SAMPLE_TODAY,
      status: "paid",
    };
    const pending: CashoutRequest = {
      id: "PAY-99",
      driverId: "DRV-10",
      amount: 3.37,
      fee: 0.5,
      method: "EcoCash",
      requestedOn: SAMPLE_TODAY,
      status: "pending",
    };

    expect(driverBalance(sampleRideOffers, [paid], "DRV-10").balance).toBe(6.44);
    expect(driverBalance(sampleRideOffers, [paid, pending], "DRV-10").balance).toBe(3.07);
  });

  it("keeps the minimum instant-pay fee on small cashouts", () => {
    expect(instantPayFee(2)).toBe(0.5);
    expect(instantPayFee(100)).toBe(1.5);
  });

  it("never displays a negative zero balance", () => {
    expect(roundMoney(-0.0000001)).toBe(0);
    expect(Object.is(roundMoney(-0.0000001), -0)).toBe(false);
  });
});

describe("driver verification", () => {
  it("counts only verified records as cleared", () => {
    expect(
      verificationProgress([
        {
          id: "KYC-1",
          driverId: "DRV-10",
          kind: "Zimbabwe national ID",
          fileName: "id.jpg",
          submittedOn: SAMPLE_TODAY,
          expiresOn: "2031-01-01",
          status: "verified",
        },
        {
          id: "KYC-2",
          driverId: "DRV-10",
          kind: "Driver's licence",
          fileName: "licence.pdf",
          submittedOn: SAMPLE_TODAY,
          expiresOn: "2028-01-01",
          status: "pending",
        },
      ]),
    ).toMatchObject({ verified: 1, pending: 1, rejected: 0 });
  });
});
