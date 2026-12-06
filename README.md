# Onny4 taxis — Fleet Command

Fleet operations console for Onny4 taxis: vehicles, drivers, compliance, dispatch,
workshop, hires, support and company money in one app.

## Stack

- React 19 + TypeScript (strict)
- TanStack Start / TanStack Router (file routes in `src/routes/`)
- Tailwind CSS v4 via `@tailwindcss/vite`
- Vite 8 with Nitro (`cloudflare-module` preset) for the production build
- Vitest + Testing Library

## Development

You need Node.js and npm.

```sh
npm install
npm run dev
```

The dev server listens on `http://localhost:8080`.

| Script            | Purpose                                     |
| ----------------- | ------------------------------------------- |
| `npm run dev`     | Vite dev server with HMR                    |
| `npm run build`   | Production build (client + server bundle)   |
| `npm run preview` | Build a preview bundle and serve it locally |
| `npm test`        | Run the Vitest suite once                   |
| `npm run lint`    | ESLint                                      |
| `npm run format`  | Prettier                                    |

## Data

All application state lives in `src/components/driver-state.tsx` and is seeded
from the typed data in `src/lib/`. Changes are saved to a versioned browser
snapshot (`onny4-fleet-demo-v1`) and survive a reload. Settings → Data has a
guarded **Reset sample data** action that restores the original records. No
live service, database or payment rail is connected yet.

Basti, the in-app help, is plain code: keyword rules over the fleet state in
`src/lib/driver-sample.ts`. It makes no model calls and calls no external AI
service.

## Structure

```
src/routes/        File-based routes (one route per screen)
src/components/    Shell, driver state provider, workspaces, shared ops UI
src/lib/           Domain logic and seeded data (ledger, reports, permissions, …)
src/test/          Vitest suites
```
# onny4
