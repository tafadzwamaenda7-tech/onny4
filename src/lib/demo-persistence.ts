export const DEMO_STORAGE_KEY = "onny4-fleet-demo-v1";
export const DEMO_STORAGE_VERSION = 1;

export type DemoSnapshot = { version: number } & Record<string, unknown>;

/**
 * Demo-only persistence boundary. No server keys, accounts, or secrets are
 * written here — only the same sample records the provider starts with.
 */
export function readDemoSnapshot(): DemoSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const snapshot = parsed as DemoSnapshot;
    return snapshot.version === DEMO_STORAGE_VERSION ? snapshot : null;
  } catch {
    return null;
  }
}

export function writeDemoSnapshot(snapshot: DemoSnapshot) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage can be full or blocked; the in-memory workspace still works.
  }
}

export function clearDemoSnapshot() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Nothing else to clean up when storage is unavailable.
  }
}
