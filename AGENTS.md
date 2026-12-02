## Project rules

- Keep dashboard presentation in shared driver components with separate content routes so navigation remains typed and each view has its own metadata.
- Keep dashboard activity in one typed source so totals and exports stay consistent as users move between pages.
- Do not edit a file whose header says it is automatically generated; regenerate it through its source instead.
- Do not put secret values in the repository. Keep server-only keys out of browser code.
- Basti (the in-app help) is deterministic: keyword rules over typed fleet state. Do not add model calls, AI SDKs, external AI services, or copy that implies an AI is answering.
- There is no database yet. If one is introduced, schema changes go through versioned migrations, never by hand-editing generated client types.
- Keep the app in a working state on `main`: type-check, tests and production build must pass before pushing. Do not rewrite already-published history (no force pushes, rebases or amends on shared commits).
