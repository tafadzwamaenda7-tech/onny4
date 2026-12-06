const LAST_RELOAD_KEY = "onny4-stale-chunk-reload";
const RELOAD_WINDOW_MS = 15_000;

// A service worker left on this origin by an older app can mix cached modules
// from that app with the current build. Vite reports that as a module
// SyntaxError; a broken worker fetch rejects the navigation request instead.
const STALE_MODULE_ERROR =
  /does not provide an export named|Failed to convert value to 'Response'|Failed to fetch dynamically imported module/i;

/**
 * A deploy (or a dev-server restart) can replace the chunk files an open tab
 * still points at. A navigation then fails its dynamic import and the click
 * looks dead until the page is refreshed. Reload at most once per window so a
 * genuinely broken build surfaces instead of trapping the tab in a loop.
 */
export function shouldReloadForStaleChunk(now: number, lastReloadAt: number | null): boolean {
  if (lastReloadAt === null) return true;
  return now - lastReloadAt > RELOAD_WINDOW_MS;
}

/** Only recover from failures that mean the tab is mixing stale files. */
export function isStaleModuleFailure(message: string | undefined): boolean {
  return typeof message === "string" && STALE_MODULE_ERROR.test(message);
}

/**
 * This app registers no service worker, so anything registered for the origin
 * is left over from another app and can serve stale modules. Removing it and
 * its caches is what lets the reload pick up a consistent build.
 */
async function removeStaleWorkerState(): Promise<void> {
  try {
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Best effort: reloading still replaces the broken module graph.
  }
}

/** Reload once, clearing whatever served the stale files. */
function reloadWithCleanState(): boolean {
  const stored = Number(window.sessionStorage.getItem(LAST_RELOAD_KEY) ?? Number.NaN);
  if (!shouldReloadForStaleChunk(Date.now(), Number.isFinite(stored) ? stored : null)) return false;

  window.sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()));
  void removeStaleWorkerState().finally(() => window.location.reload());
  return true;
}

const WORKER_CLEARED_KEY = "onny4-stale-worker-cleared";

/**
 * If a worker is already intercepting this tab, drop it before it can serve a
 * mixed build. This app never registers one, so a controller means a previous
 * app on this origin left it behind.
 */
function clearWorkerOnLoad(): void {
  if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return;
  if (window.sessionStorage.getItem(WORKER_CLEARED_KEY)) return;

  window.sessionStorage.setItem(WORKER_CLEARED_KEY, "1");
  void removeStaleWorkerState().finally(() => window.location.reload());
}

/** Vite dispatches `vite:preloadError` when a lazy chunk can no longer load. */
export function installStaleChunkRecovery(): void {
  if (typeof window === "undefined") return;

  window.addEventListener("vite:preloadError", (event) => {
    // Stop Vite's throw only when we can recover: a repeat failure should be visible.
    if (reloadWithCleanState()) event.preventDefault();
  });

  window.addEventListener("error", (event) => {
    if (isStaleModuleFailure(event.message)) reloadWithCleanState();
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason: unknown = event.reason;
    const message =
      typeof reason === "string"
        ? reason
        : reason && typeof reason === "object" && "message" in reason
          ? String(reason.message)
          : undefined;
    if (isStaleModuleFailure(message)) reloadWithCleanState();
  });

  clearWorkerOnLoad();
}
