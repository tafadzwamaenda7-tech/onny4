import type { ApprovalPolicy } from "@/lib/app-settings";
import { money, type CashRecord } from "@/lib/fleet-sample";

function normalizeName(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Money values at or above the policy threshold need a Tier-2 signature. */
export function needsTier2(policy: ApprovalPolicy, amount: number) {
  return policy.signatureRequired && amount >= policy.tier2Threshold;
}

/** A hand-in that has been counted once but still waits for the signed second approval. */
export function awaitingTier2(record: CashRecord) {
  return Boolean(record.tier2Required && !record.secondApprovedBy && record.status !== "banked");
}

/** The typed signature must match the signed-in account holder's full name. */
export function signatureMatches(typed: string, signerName: string) {
  return normalizeName(typed) === normalizeName(signerName);
}

export function policyLabel(policy: ApprovalPolicy) {
  if (!policy.signatureRequired) return "Single approval on every hand-in";
  return `${money(policy.tier2Threshold)} and above need an owner or admin signature`;
}

export function tier2Summary(records: CashRecord[]) {
  const queued = records.filter(awaitingTier2);
  return {
    count: queued.length,
    total: queued.reduce((total, record) => total + record.amount, 0),
    records: queued,
  };
}
