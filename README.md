# PRACTO / REQUEST JOURNEY

> **Honesty Notice:** Conceptual simulation. Not Practo's actual infrastructure or source code. Practo has not publicly disclosed its internal architecture or source code. Built for a university Web Technologies presentation.

Interactive static web simulation tracing how a doctor search, slot check, and appointment booking travel through a **React 18 + Node.js (Express) + Relational Database** stack.

## Architecture Overview

```text
[CLIENTS]                  [EDGE]                         [NODE.JS BACKEND]            [DATA]
React (Desktop) ──┐
                  ├──▶ Load Balancer ─▶ HTTPS/TLS ─┬─▶ Cache (TTL)                  ┌─▶ Relational DB
React (Mobile)  ──┘                                └─▶ API Gateway ─▶ Express Auth ─┼─▶ Backups
                                                                           │
                                                                 ┌─────────┼─────────┐
                                                                 ▼         ▼         ▼
                                                              Search  Appointment  Payment
                                                                           │
                                                                           ▼
                                                                      Notification ──▶ [EXTERNAL]
                                                                                     SMS/Email, PSP, Video
```

## Scenarios (Slides 03–12)

| Code | Scenario                 | Slides             | Key Concept                                                                                       |
| ---- | ------------------------ | ------------------ | ------------------------------------------------------------------------------------------------- |
| `S1` | Doctor search            | Slides 3–4         | `encodeURIComponent`, cache hit/miss, loading/ready/empty/error UI states                         |
| `S2` | Slot requests with abort | Slides 3, 5        | `AbortController` cleanup in `useEffect` + "Disable Abort" stale-data bug toggle                  |
| `S3` | Book a slot              | Slides 3, 7, 9, 10 | `POST /api/appointments` middleware chain, session-derived `patientId`, ACID tx, SMS              |
| `S4` | Double booking           | Slide 8            | Parallel lanes for Patient A & B racing on slot `#42` (`rowCount=1` COMMIT vs `0` ROLLBACK `409`) |
| `S5` | Payment path             | Slide 10           | Payment Gateway capture inside tx; payment failure rolls back slot claim cleanly                  |
| `S6` | Failure tour             | Slides 7, 12       | `401`, `400`, `409`, and `500` mapped to exact Express middleware & React UI states               |

## Running Locally

```bash
npm ci
npm run dev
```

### Verification Commands

```bash
npm run lint          # ESLint
npm run format:check  # Prettier
npm run typecheck     # TypeScript strict project check
npm test              # Vitest unit tests (middleware order, tx rollback, 409 conflict)
npm run build         # Production build in dist/
```

## Repository Layout

- `src/engine/` — Mock Express router, ordered middleware pipeline, in-memory relational database, event stream builder, and Zustand store
- `src/scenes/` — Low-poly 3D diorama (`react-three-fiber`, `@react-three/drei`, `@react-three/postprocessing` Outline/Vignette/SMAA), Lenis + GSAP scroll camera rail, plus 2D SVG fallback (`architectureGraph.ts`) for mobile & `prefers-reduced-motion`
- `src/scenarios/` — Deterministic scenario event generators (`S1`–`S6`)
- `src/components/` — Asymmetric floating Hero, Domain strip, open-sheet Inspector, Pill Control Dock, typographic Slide 4–12 Deep-Dives, custom morphing cursor, and Footer
- `src/styles/` — Diorama palette (`#0A0A0A`, `#16130F`, `#EDE7DB`, `#F5C542`, `#FF6B4A`, `#6EE7B7`), self-hosted `Instrument Serif`, `Geist`, and `Geist Mono` fonts, and static 3% film grain
- `tests/` — Vitest tests for router middleware order, transaction rollback, and scenario streams
- `docs/slide-map.md` — Slide-by-slide mapping from presentation deck to components

## Deployment & Branch Protection

- **CI (`.github/workflows/ci.yml`)**: Runs on PRs and pushes to `main` (`lint`, `format:check`, `typecheck`, `test`, `build`, artifact upload, and non-blocking Lighthouse CI).
- **Deploy (`.github/workflows/deploy.yml`)**: Runs on `main` after CI succeeds, builds with `VITE_BASE_PATH=/<repo>/`, and deploys to GitHub Pages via `actions/deploy-pages`.
- **Recommended GitHub Settings**: Enable GitHub Pages (Source: _GitHub Actions_) and configure branch protection on `main` requiring the `Lint, Typecheck, Test & Build` check.
