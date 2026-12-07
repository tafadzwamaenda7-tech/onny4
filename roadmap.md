# Dashboard

- [x] Build the screenshot-inspired driver dashboard and shared navigation.
- [x] Add sample map, earnings, chat, and profile views with working controls.
- [x] Verify navigation, dashboard interactions, and mobile layout.

# Quality refinement

- [x] Refine the design and layout consistently across all five pages.
- [x] Keep sample availability, profile edits, and chat consistent across navigation.
- [x] Complete trip details, earnings export, map controls, and independent notifications.
- [x] Test controls end-to-end and inspect all pages on desktop and small screens.

# Workflow audit

- [x] Audit every route, navigation link, dialog, and cross-page state mutation.
- [x] Remove role-specific dead ends in roster, tracking, driver recovery, and SOS.
- [x] Complete the verification upload workflow with shared state and audit entries.
- [x] Persist the demo workspace locally and add a guarded reset in Settings.
- [x] Add regression tests for workflow links and the persistence boundary.
- [x] Gate shared actions and links by role route access so no role is sent to a blocked screen.

# Full workflow verification

- [x] Crawl every reachable screen for each of the eight roles and record blocked destinations.
- [x] Route manager team actions to Drivers instead of the owner/admin Team screen.
- [x] Hide the mechanic's cross-role driver link on vehicle files.
- [x] Hide team and driver-detail actions from roles that cannot open those screens.
- [x] Give the 404 and load-error screens role-agnostic recovery links.
- [x] Re-run type check, unit tests, lint, and the production build.

# Navigation reliability

- [x] Re-check every sidebar and dock route, dialog, and role switch in a fresh browser session.
- [x] Run one dev server on port 8080 with a clean dependency cache instead of two sharing one cache.
- [x] Reload once when a route chunk goes missing after a deploy or dev-server restart so links recover.
- [x] Clear a leftover service worker and its caches when stale modules break hydration on this origin.

# Corporate approvals

- [x] Add a configurable Tier-2 approval policy in Settings with a USD threshold and signature toggle.
- [x] Hold hand-ins at or above the threshold after the first count until an owner or admin signs the full signed-in name.
- [x] Skip held records in "Bank all" and show the held count so cash cannot bypass the signature gate.
- [x] Add a Tier-2 sign-off queue with typed signature, audit proof lines, and policy messaging on Approvals.
- [x] Add an owner/admin oversight panel to Money: cash by driver, held signatures, and open tickets, incidents, and disputes.
- [x] Add role assignment from the Team page with a policy explanation for owner, admin, and manager scopes.
- [x] Keep the capability matrix aligned with permissions, including manager cash recording and owner/admin-only sign-off.
- [x] Re-run type check, unit tests, lint, and the production build after the approval workflow changes.

# End-to-end verification

- [x] Crawl every route for all eight roles and confirm allowed screens render with the expected heading and blocked ones explain the role restriction.
- [x] Exercise every visible action on each screen, including dialogs, forms, and validation errors.
- [x] Confirm each write flow persists to storage and logs an audit row: cash, expenses, dispatch, fleet, drivers, compliance, shifts, reports, money, team, support, sales, workshop, chat, and driver apps.
- [x] Reset the sample workspace and confirm the starting role, approval threshold, and pending cash records.
- [x] Give batched audit entries unique ids by reserving the id before the state update.
- [x] Keep tracker recharge and renewal dates timezone-safe and forward-only so a recharge always extends the expiry.
- [x] Re-run type check, unit tests, lint, and the production build after the verification fixes.

# Live map & heatmaps

- [x] Persist live trip progress in the demo snapshot so the car keeps its position between pages and reloads.
- [x] Advance active trips on a shared provider tick instead of a per-screen timer, and clear progress when a trip completes.
- [x] Add a Demand heat layer to the fleet map with weighted surge blobs, a legend, and a hotspot summary.
- [x] Show the destination and live ETA in fleet pins, dispatch location rows, vehicle files, and the driver's own current-work card.
- [x] Add a straight-line ETA fallback on the tracking screen so an ETA still appears when road routing is blocked.
- [x] Render a schematic street grid with an offline badge when map tiles fail so pins, routes, and heat still display.
- [x] Add unit tests for demand heat and trip estimates, then re-run type check, tests, lint, and the build.


