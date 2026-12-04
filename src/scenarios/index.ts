import type { ScenarioDefinition } from '../engine/eventStream';
import type { FaultConfig, ScenarioId, SimEvent } from '../engine/types';
import { InMemoryDatabase } from '../engine/database';
import { buildS1SearchEvents, buildS2SlotAbortEvents } from './searchAndAbort';
import {
  buildS3BookingEvents,
  buildS4DoubleBookingEvents,
  buildS5PaymentEvents,
  buildS6FailureTourEvents,
} from './bookingScenarios';

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  S1: {
    id: 'S1',
    code: 'S1',
    title: 'Doctor search',
    slides: 'Slides 3–4',
    summary: 'React encodes query state, hits cache/Express search module, and renders states.',
    buildEvents: buildS1SearchEvents,
  },
  S2: {
    id: 'S2',
    code: 'S2',
    title: 'Slot requests with abort',
    slides: 'Slides 3, 5',
    summary: 'Switching doctors aborts stale in-flight fetch via AbortController cleanup.',
    buildEvents: buildS2SlotAbortEvents,
  },
  S3: {
    id: 'S3',
    code: 'S3',
    title: 'Book a slot',
    slides: 'Slides 3, 7, 9, 10',
    summary: 'POST /api/appointments runs middleware chain, transaction, and confirmation.',
    buildEvents: buildS3BookingEvents,
  },
  S4: {
    id: 'S4',
    code: 'S4',
    title: 'Double booking',
    slides: 'Slide 8',
    summary: 'Two patients race on slot #42; one commits 201 and the second rolls back with 409.',
    buildEvents: buildS4DoubleBookingEvents,
  },
  S5: {
    id: 'S5',
    code: 'S5',
    title: 'Payment path',
    slides: 'Slide 10',
    summary: 'Optional Payment module -> Payment gateway capture with rollback on failure.',
    buildEvents: buildS5PaymentEvents,
  },
  S6: {
    id: 'S6',
    code: 'S6',
    title: 'Failure tour',
    slides: 'Slides 7, 12',
    summary: '400, 401, 409, and 500 responses mapped to middleware and React UI states.',
    buildEvents: buildS6FailureTourEvents,
  },
};

export const SCENARIO_LIST: ScenarioDefinition[] = [
  SCENARIOS.S1,
  SCENARIOS.S2,
  SCENARIOS.S3,
  SCENARIOS.S4,
  SCENARIOS.S5,
  SCENARIOS.S6,
];

export function runScenario(scenarioId: ScenarioId, faults: FaultConfig): SimEvent[] {
  const db = new InMemoryDatabase();
  return SCENARIOS[scenarioId].buildEvents(db, faults);
}
