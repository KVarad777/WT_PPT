import { describe, expect, it } from 'vitest';
import { InMemoryDatabase } from '../src/engine/database';
import {
  bookSlotTransactional,
  createPractoMockApp,
  dispatchMockRequest,
} from '../src/engine/bookingService';

describe('Express mock router & middleware chain', () => {
  it('executes middleware in exact order on successful booking (201)', () => {
    const db = new InMemoryDatabase();
    const app = createPractoMockApp(db);

    const res = dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sess_patient_7',
      },
      rawBody: { slotId: 42, patientId: 999 },
    });

    expect(res.status).toBe(201);
    expect(res.middlewareTrace).toEqual([
      'jsonParser',
      'requireLogin',
      'validateSlotBody',
      'appointmentBookingHandler',
    ]);
    // Security rule: patientId always derived from session (7), never body (999)
    expect((res.body as { patientId: number }).patientId).toBe(7);
  });

  it('halts at requireLogin with 401 when session token is missing', () => {
    const db = new InMemoryDatabase();
    const app = createPractoMockApp(db);

    const res = dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: { 'Content-Type': 'application/json' },
      rawBody: { slotId: 42 },
    });

    expect(res.status).toBe(401);
    expect(res.middlewareTrace).toEqual(['jsonParser', 'requireLogin', 'errorMiddleware']);
  });

  it('halts at validateSlotBody with 400 when slotId is invalid', () => {
    const db = new InMemoryDatabase();
    const app = createPractoMockApp(db);

    const res = dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_7' },
      rawBody: { slotId: -10 },
    });

    expect(res.status).toBe(400);
    expect(res.middlewareTrace).toEqual([
      'jsonParser',
      'requireLogin',
      'validateSlotBody',
      'errorMiddleware',
    ]);
  });

  it('routes unexpected errors through errorMiddleware as 500', () => {
    const db = new InMemoryDatabase();
    const app = createPractoMockApp(db, () => ({ simulateServerError: true }));

    const res = dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_7' },
      rawBody: { slotId: 42 },
    });

    expect(res.status).toBe(500);
    expect(res.middlewareTrace.at(-1)).toBe('errorMiddleware');
  });
});

describe('Transactional booking & concurrency control', () => {
  it('rolls back slot claim when payment capture fails', () => {
    const db = new InMemoryDatabase();
    const before = db.snapshot();

    expect(() =>
      bookSlotTransactional(db, 7, 42, {
        requirePayment: true,
        simulatePaymentFailure: true,
      }),
    ).toThrow(/PAYMENT_FAILED|declined/i);

    const after = db.snapshot();
    const slot42 = after.availability.find((s) => s.id === 42);
    expect(slot42?.status).toBe('free');
    expect(after.appointments.length).toBe(before.appointments.length);
    expect(after.payments.length).toBe(before.payments.length);
  });

  it('awards 201 to the first patient and 409 conflict to the second on the same slot', () => {
    const db = new InMemoryDatabase();
    const app = createPractoMockApp(db);

    const resA = dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_7' },
      rawBody: { slotId: 42 },
    });

    const resB = dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_12' },
      rawBody: { slotId: 42 },
    });

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(409);
    expect((resB.body as { error: string }).error).toBe('SLOT_ALREADY_TAKEN');

    const finalSlot = db.findSlotById(42);
    expect(finalSlot?.status).toBe('booked');
    expect(db.snapshot().appointments.filter((a) => a.slotId === 42)).toHaveLength(1);
  });
});
