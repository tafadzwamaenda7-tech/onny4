import { describe, expect, it } from "vitest";
import {
  jobForFault,
  jobOutstandingParts,
  jobPartsCost,
  jobTotal,
  jobTotals,
  nextJobId,
  nextOrderId,
  sampleJobCards,
  samplePartOrders,
} from "@/lib/workshop-sample";

const job = (id: string) => sampleJobCards.find((item) => item.id === id)!;

describe("workshop job cards", () => {
  it("totals the job board around the sample cards", () => {
    const totals = jobTotals(sampleJobCards, samplePartOrders);
    expect(totals.active).toBe(4);
    expect(totals.booked).toBe(1);
    expect(totals.inBay).toBe(1);
    expect(totals.waitingParts).toBe(1);
    expect(totals.ready).toBe(1);
    expect(totals.collected).toBe(2);
    expect(totals.outstandingOrders).toBe(2);
    expect(totals.orderedValue).toBe(405);
    expect(totals.partsValue).toBe(237);
  });

  it("returns zeroes for an empty board", () => {
    const totals = jobTotals([], []);
    expect(totals.active).toBe(0);
    expect(totals.ready).toBe(0);
    expect(totals.outstandingOrders).toBe(0);
    expect(totals.orderedValue).toBe(0);
  });

  it("adds labour and received parts to the job total", () => {
    expect(jobPartsCost(job("JOB-509"))).toBe(27);
    expect(jobTotal(job("JOB-509"))).toBe(52);
    expect(jobTotal(job("JOB-504"))).toBe(310);
    expect(jobTotal(job("JOB-508"))).toBe(180);
  });

  it("separates outstanding orders from received and cancelled ones", () => {
    expect(jobOutstandingParts("JOB-508", samplePartOrders).map((order) => order.id)).toEqual([
      "PO-304",
    ]);
    expect(jobOutstandingParts("JOB-506", samplePartOrders).map((order) => order.id)).toEqual([
      "PO-303",
    ]);
    expect(jobOutstandingParts("JOB-507", samplePartOrders)).toEqual([]);
    expect(jobOutstandingParts("JOB-509", samplePartOrders)).toEqual([]);
  });

  it("finds the live job behind a fault", () => {
    expect(jobForFault(sampleJobCards, "FLT-309")?.id).toBe("JOB-508");
    expect(jobForFault(sampleJobCards, "FLT-310")?.id).toBe("JOB-506");
    expect(jobForFault(sampleJobCards, "FLT-308")).toBeUndefined();
  });

  it("continues job and order numbering", () => {
    expect(nextJobId(sampleJobCards)).toBe("JOB-510");
    expect(nextJobId([])).toBe("JOB-501");
    expect(nextOrderId(samplePartOrders)).toBe("PO-305");
    expect(nextOrderId([])).toBe("PO-300");
  });
});
