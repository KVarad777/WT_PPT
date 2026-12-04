# Slide-to-Component & Scenario Map

> Conceptual simulation. Not Practo's actual infrastructure or source code.

| Slide    | Topic                                                   | Scenario / Step                                        | UI Component(s)                                                                   |
| -------- | ------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Slide 01 | Title & Framing                                         | Hero CTA (`Run the booking`)                           | `src/components/HeroSection.tsx`, `src/components/LayoutShell.tsx`                |
| Slide 02 | Booking Domain Flow (`Search → Compare → Slots → Book`) | Domain Strip (Verified public Book page vs Conceptual) | `src/components/DomainSection.tsx`                                                |
| Slide 03 | Full-Stack Architecture Overview                        | All scenarios (`S1`–`S6`)                              | `src/components/IsometricBoard.tsx`, `src/scenes/architectureGraph.ts`            |
| Slide 04 | React Doctor Search & UI States                         | `S1` (`buildS1SearchEvents`)                           | `src/scenarios/searchAndAbort.ts`, `src/components/DeepDivePanels.tsx`            |
| Slide 05 | Concurrent Slot Requests & `AbortController`            | `S2` (`buildS2SlotAbortEvents`)                        | `src/scenarios/searchAndAbort.ts`, `src/components/DeepDivePanels.tsx`            |
| Slide 06 | Request/Response Telemetry & Live Logs                  | Inspector tabs (`Request`, `Response`, `Log`)          | `src/components/InspectorDrawer.tsx`, `src/components/ControlDock.tsx`            |
| Slide 07 | Express Routes, Middleware Chain & Error Handling       | `S3` steps 2–3, `S6` (`MockExpressRouter`)             | `src/engine/router.ts`, `src/components/DeepDivePanels.tsx`                       |
| Slide 08 | Double-Booking Prevention & Row-Level Locks             | `S4` (`buildS4DoubleBookingEvents`)                    | `src/scenarios/bookingScenarios.ts`, `src/engine/database.ts`                     |
| Slide 09 | Session Identity & Server-Side Ownership                | `S3` (`requireLogin` derives `req.session.userId`)     | `src/engine/router.ts`, `src/engine/bookingService.ts`                            |
| Slide 10 | End-to-End Booking & Optional Payment Rollback          | `S3`, `S5` (`buildS5PaymentEvents`)                    | `src/scenarios/bookingScenarios.ts`, `src/components/DeepDivePanels.tsx`          |
| Slide 11 | Relational ER Model (7 Tables)                          | `Data` inspector tab + Interactive ER Diagram          | `src/components/ErDiagramPanel.tsx`, `src/engine/database.ts`                     |
| Slide 12 | Security, Vitest Testing, Monitoring & References       | `S6` (`buildS6FailureTourEvents`) + Footer `[1]–[12]`  | `src/components/DeepDivePanels.tsx`, `src/components/FooterSection.tsx`, `tests/` |
