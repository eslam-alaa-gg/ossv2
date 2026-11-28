# OSS Incremental Refactoring Roadmap

## Goals

- Improve separation of concerns and make feature code easier to locate.
- Preserve current routes, API contracts, persisted data, visual behavior, and authentication boundaries.
- Reduce oversized route components without replacing working features.
- Make every change small enough to review and verify independently.

## Current architecture snapshot

- `src/app`: Next.js App Router pages, layouts, and API route handlers.
- `src/components`: shared UI and feature-facing React components.
- `src/lib`: client utilities, domain helpers, preferences, and server services.
- `src/db`: Drizzle PostgreSQL connection and schema definitions.
- `drizzle`: ordered database migrations and snapshots.
- `tests/e2e.mjs`: database-backed API end-to-end regression suite.

## Refactoring phases

### Phase 1 — Focus Zone boundaries

- Move pure timer modes, limits, wallpaper metadata, and time formatting out of the route component.
- Extract presentation-only wallpaper rendering into a focused component.
- Next: split Focus Zone overlays and music controls into cohesive components, preserving their current state and dismissal behavior.

### Phase 2 — Server/API consistency

- Map API routes to their authentication, validation, ownership, and response responsibilities.
- Consolidate only genuinely duplicated patterns around the existing `handle`, `body`, `requireUser`, and ownership helpers.
- Preserve owner scoping, CSRF/origin checks, rate limits, and current response contracts.

### Phase 3 — Feature page decomposition

- Audit the largest route components and identify cohesive UI/state boundaries.
- Extract reusable feature components and domain hooks incrementally.
- Keep route files as composition/orchestration layers; avoid moving state across boundaries unless behavior is fully covered.

### Phase 4 — Database and domain organization

- Review the Drizzle schema, query ownership, indexes, and migration history.
- Split schema modules only if dependency ordering and Drizzle discovery can be preserved.
- No destructive schema changes or migration rewrites as part of structural refactoring.

### Phase 5 — Shared UI and quality gates

- Identify repeated UI patterns before extending the existing design system.
- Check keyboard behavior, focus management, RTL, reduced motion, and touch layouts.
- Add targeted tests where gaps are found and keep the API E2E suite as a regression gate.

## Required verification per slice

1. TypeScript typecheck.
2. ESLint.
3. Production build.
4. Relevant API/E2E or focused component tests.
5. Review the actual diff for accidental route, data, or behavior changes.

The repository CI workflow currently runs typecheck, ESLint, production build, Drizzle migrations, and database-backed API E2E tests.

## Safety rules

- Work on a dedicated refactoring branch and keep `main` unchanged.
- Do not change public routes, API payloads, database semantics, or UI behavior unintentionally.
- Do not remove or replace a working feature merely to simplify code.
- Do not deploy Preview or Production, or merge this work, without explicit approval.
