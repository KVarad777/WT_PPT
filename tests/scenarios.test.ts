import { describe, expect, it } from 'vitest';
import { DEFAULT_FAULTS } from '../src/engine/types';
import { runScenario } from '../src/scenarios';

describe('Scenario event streams (S1–S6)', () => {
  it('S1 Doctor search honours cache hit fault toggle', () => {
    const missEvents = runScenario('S1', DEFAULT_FAULTS);
    const hitEvents = runScenario('S1', { ...DEFAULT_FAULTS, cacheHit: true });

    expect(missEvents.some((e) => e.to === 'db-primary')).toBe(true);
    expect(hitEvents.some((e) => e.to === 'db-primary')).toBe(false);
    expect(hitEvents.at(-1)?.httpStatus).toBe(200);
  });

  it('S2 Slot abort cancels Request A by default and reproduces stale bug when disabled', () => {
    const safeEvents = runScenario('S2', DEFAULT_FAULTS);
    const buggyEvents = runScenario('S2', { ...DEFAULT_FAULTS, disableAbort: true });

    expect(safeEvents.some((e) => e.status === 'aborted')).toBe(true);
    expect(buggyEvents.some((e) => e.status === 'err' && e.label.includes('STALE'))).toBe(true);
  });

  it('S3 Book a slot commits slot #42 and notifies SMS provider', () => {
    const events = runScenario('S3', DEFAULT_FAULTS);
    const last = events.at(-1);
    expect(last?.to).toBe('ext-comms');
    expect(last?.status).toBe('ok');
    expect(last?.dbSnapshot.availability.find((s) => s.id === 42)?.status).toBe('booked');
  });

  it('S4 Double booking shows parallel lanes with one 201 and one 409', () => {
    const events = runScenario('S4', DEFAULT_FAULTS);
    expect(events.some((e) => e.httpStatus === 201 && e.laneSummary?.laneA.status === 'ok')).toBe(
      true,
    );
    expect(events.some((e) => e.httpStatus === 409 && e.laneSummary?.laneB.status === 'err')).toBe(
      true,
    );
  });

  it('S5 Payment failure rolls slot #42 back to free', () => {
    const events = runScenario('S5', { ...DEFAULT_FAULTS, paymentFails: true });
    const last = events.at(-1);
    expect(last?.httpStatus).toBe(402);
    expect(last?.dbSnapshot.availability.find((s) => s.id === 42)?.status).toBe('free');
  });

  it('S6 Failure tour covers 401, 400, 409, and 500', () => {
    const events = runScenario('S6', DEFAULT_FAULTS);
    const statuses = events.map((e) => e.httpStatus);
    expect(statuses).toEqual([401, 400, 409, 500]);
  });
});
