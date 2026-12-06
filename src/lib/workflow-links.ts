import type { AccountRole } from "@/lib/fleet-sample";
import { can } from "@/lib/permissions";

export type TeamEntry = "/team" | "/drivers";

/** Team access is owner/admin only; operations roles manage people from Drivers. */
export function teamEntry(role: AccountRole): TeamEntry {
  return can(role, "team.manage") ? "/team" : "/drivers";
}

export type DispatchEntry = { to: "/dispatch" | "/support/tickets"; label: string } | null;

/** Give every role a working next step from the shared roster screen. */
export function dispatchEntry(role: AccountRole): DispatchEntry {
  if (can(role, "dispatch.manage")) return { to: "/dispatch", label: "Open dispatch" };
  if (can(role, "support.tickets")) return { to: "/support/tickets", label: "Open tickets" };
  return null;
}

/** A driver cannot open the owner profile, so recover into their own workspace. */
export function noDriverRecoveryRoute(role: AccountRole): "/driver/profile" | "/profile" {
  return role === "driver" ? "/driver/profile" : "/profile";
}

export type SosAction = "raise" | "respond" | "none";

export function sosActionFor(role: AccountRole): SosAction {
  if (can(role, "sos.raise")) return "raise";
  if (can(role, "sos.respond")) return "respond";
  return "none";
}

export type ReviewTarget = "/fleet" | "/compliance" | "/money" | "/approvals";

/** Follow the most urgent decision, then the busiest queue, instead of a fixed page. */
export function reviewAllTarget(
  alerts: readonly { tone: string; to: ReviewTarget }[],
): ReviewTarget {
  const urgent = alerts.find((alert) => alert.tone === "danger");
  if (urgent) return urgent.to;
  if (alerts.length === 0) return "/compliance";

  const counts = new Map<ReviewTarget, number>();
  for (const alert of alerts) counts.set(alert.to, (counts.get(alert.to) ?? 0) + 1);
  return (
    [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ??
    "/compliance"
  );
}

export type TrackingHome =
  "/dispatch" | "/fleet" | "/driver" | "/support" | "/sales" | "/accounting";

/** The tracking screen is shared, so send each role back to a page it can actually open. */
export function trackingHome(role: AccountRole): TrackingHome {
  if (can(role, "dispatch.manage")) return "/dispatch";
  if (can(role, "fleet.manage")) return "/fleet";
  if (role === "support") return "/support";
  if (role === "sales") return "/sales";
  if (role === "accounting") return "/accounting";
  return "/driver";
}
