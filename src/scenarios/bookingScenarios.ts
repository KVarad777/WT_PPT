import { createPractoMockApp, dispatchMockRequest } from '../engine/bookingService';
import type { InMemoryDatabase } from '../engine/database';
import { EventStreamBuilder } from '../engine/eventStream';
import type { FaultConfig, SimEvent } from '../engine/types';

const S3_MIDDLEWARE_SNIPPET = `// Illustrative, not Practo's actual source code
router.post('/api/appointments',
  express.json(),          // 1. Parse JSON body
  requireLogin,            // 2. patientId = req.session.userId (never body!)
  validateSlotBody,        // 3. Assert positive integer slotId
  bookAppointmentHandler,  // 4. Run ACID transaction
  errorMiddleware          // 5. Map 400/401/409/500 safely
);`;

const S3_TX_SNIPPET = `// Illustrative, not Practo's actual source code
await tx.query('BEGIN');
const claim = await tx.query(
  "UPDATE Availability SET status='booked' WHERE id=$1 AND status='free'",
  [slotId]
);
if (claim.rowCount === 0) { await tx.query('ROLLBACK'); throw new ConflictError(); }
await tx.query('INSERT INTO Appointment (patient_id, slot_id) VALUES ($1,$2)', [patientId, slotId]);
await tx.query('COMMIT');`;

const S4_RACE_SNIPPET = `-- Illustrative, not Practo's actual source code
-- Patient A (Desktop) & Patient B (Mobile) race for slot #42:
BEGIN;
UPDATE Availability SET status = 'booked' WHERE id = 42 AND status = 'free';
-- Tx A acquires row lock first -> rowCount = 1 -> COMMIT (201)
-- Tx B waits, sees status='booked' -> rowCount = 0 -> ROLLBACK (409)`;

const S5_PAYMENT_SNIPPET = `// Illustrative, not Practo's actual source code
const claim = tx.claimFreeSlot(slotId);
const appt = tx.insertAppointment(patientId, slotId);
const charge = await paymentGateway.capture({ amount: 800, appointmentId: appt.id });
if (!charge.ok) {
  tx.rollback(); // releases slot #42 back to 'free'
  return res.status(402).json({ error: 'PAYMENT_FAILED' });
}
tx.commit();`;

const S6_FAILURE_SNIPPET = `// Illustrative, not Practo's actual source code
function errorMiddleware(err, req, res, _next) {
  logger.error({ path: req.path, status: err.status ?? 500, code: err.code });
  res.status(err.status ?? 500).json({
    error: err.code ?? 'INTERNAL_SERVER_ERROR',
    message: err.status ? err.message : 'Something went wrong. Please retry.',
  });
}`;

export function buildS3BookingEvents(db: InMemoryDatabase, faults: FaultConfig): SimEvent[] {
  const stream = new EventStreamBuilder('S3', db, faults);
  if (faults.slotAlreadyTaken) {
    db.setSlotStatus(42, 'booked');
  }

  const app = createPractoMockApp(db, () => ({
    simulateServerError: faults.simulateServerError,
  }));

  const slotIdValue: unknown = faults.invalidSlotId ? 'forty-two' : 42;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(faults.notSignedIn ? {} : { Authorization: 'Bearer sess_patient_7' }),
  };
  const reqSnap = {
    method: 'POST',
    path: '/api/appointments',
    headers,
    body: { slotId: slotIdValue },
  };

  const mockRes = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers,
    rawBody: { slotId: slotIdValue },
  });

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: 'POST /appt',
    payload: 'Patient A clicks slot #42 (10:30 IST); React sends POST /api/appointments',
    baseDurationMs: 11,
    status: 'flight',
    slideRef: 'Slides 3, 10',
    codeRef: {
      title: 'Express Middleware Pipeline',
      snippet: S3_MIDDLEWARE_SNIPPET,
      activeLine: 2,
    },
    requestSnapshot: reqSnap,
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  stream.push({
    from: 'edge-lb',
    to: 'edge-gateway',
    label: 'TLS + GW',
    payload: 'HTTPS/TLS terminates and API Gateway forwards request to Express',
    baseDurationMs: 9,
    status: 'flight',
    slideRef: 'Slide 3',
    codeRef: {
      title: 'Express Middleware Pipeline',
      snippet: S3_MIDDLEWARE_SNIPPET,
      activeLine: 3,
    },
    requestSnapshot: reqSnap,
    logMethod: 'TLS',
    logPath: '/api/appointments',
  });

  stream.push({
    from: 'edge-gateway',
    to: 'api-express',
    label: 'requireLogin',
    payload: faults.notSignedIn
      ? 'requireLogin middleware: missing Authorization token -> 401 Unauthorized'
      : 'requireLogin derives patientId=7 strictly from session (never from req.body)',
    baseDurationMs: 7,
    status: faults.notSignedIn ? 'err' : 'flight',
    httpStatus: faults.notSignedIn ? 401 : undefined,
    slideRef: 'Slides 7, 12',
    codeRef: {
      title: 'Express Middleware Pipeline',
      snippet: S3_MIDDLEWARE_SNIPPET,
      activeLine: 4,
    },
    requestSnapshot: reqSnap,
    responseSnapshot: faults.notSignedIn
      ? { status: 401, latencyMs: 27, body: mockRes.body }
      : undefined,
    logMethod: 'AUTH',
    logPath: '/api/appointments',
  });

  if (faults.notSignedIn) {
    stream.push({
      from: 'api-express',
      to: 'client-desktop',
      label: '401 AUTH',
      payload: 'React redirects unauthenticated patient to Sign-in modal',
      baseDurationMs: 9,
      status: 'err',
      httpStatus: 401,
      slideRef: 'Slide 7',
      codeRef: {
        title: 'Express Middleware Pipeline',
        snippet: S3_MIDDLEWARE_SNIPPET,
        activeLine: 7,
      },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 401, latencyMs: 36, body: mockRes.body },
      logMethod: 'POST',
      logPath: '/api/appointments',
    });
    return stream.build();
  }

  stream.push({
    from: 'api-express',
    to: 'mod-appointment',
    label: faults.invalidSlotId ? '400 VALID' : 'validate',
    payload: faults.invalidSlotId
      ? 'validateSlotBody rejects slotId="forty-two" -> 400 Bad Request'
      : 'validateSlotBody confirms slotId=42 is a positive integer; enters Appointment Module',
    baseDurationMs: 6,
    status: faults.invalidSlotId ? 'err' : 'flight',
    httpStatus: faults.invalidSlotId ? 400 : undefined,
    slideRef: 'Slide 7',
    codeRef: {
      title: 'Express Middleware Pipeline',
      snippet: S3_MIDDLEWARE_SNIPPET,
      activeLine: 5,
    },
    requestSnapshot: reqSnap,
    responseSnapshot: faults.invalidSlotId
      ? { status: 400, latencyMs: 33, body: mockRes.body }
      : undefined,
    logMethod: 'VAL',
    logPath: '/api/appointments',
  });

  if (faults.invalidSlotId) {
    stream.push({
      from: 'api-express',
      to: 'client-desktop',
      label: '400 ERR',
      payload: 'React displays inline validation alert for invalid slot input',
      baseDurationMs: 8,
      status: 'err',
      httpStatus: 400,
      slideRef: 'Slide 7',
      codeRef: {
        title: 'Express Middleware Pipeline',
        snippet: S3_MIDDLEWARE_SNIPPET,
        activeLine: 7,
      },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 400, latencyMs: 41, body: mockRes.body },
      logMethod: 'POST',
      logPath: '/api/appointments',
    });
    return stream.build();
  }

  const isSuccess = mockRes.status === 201;

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: isSuccess ? 'TX COMMIT' : `${mockRes.status} ROLLBACK`,
    payload: isSuccess
      ? 'BEGIN -> UPDATE Availability SET status="booked" (rowCount=1) -> INSERT Appointment -> COMMIT'
      : `Transaction aborted (${mockRes.status}): ${JSON.stringify(mockRes.body)}`,
    baseDurationMs: 16,
    status: isSuccess ? 'ok' : 'err',
    httpStatus: mockRes.status,
    slideRef: 'Slides 8, 9, 10',
    codeRef: {
      title: 'Transactional Booking Service',
      snippet: S3_TX_SNIPPET,
      activeLine: isSuccess ? 8 : 6,
    },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: mockRes.status, latencyMs: 49, body: mockRes.body },
    changedTable: isSuccess ? 'availability' : undefined,
    changedRowIds: isSuccess ? [42] : undefined,
    logMethod: 'SQL',
    logPath: isSuccess ? 'COMMIT slot #42' : `ROLLBACK ${mockRes.status}`,
  });

  if (!isSuccess) {
    stream.push({
      from: 'api-express',
      to: 'client-desktop',
      label: `${mockRes.status} ERR`,
      payload: `Error middleware returns ${mockRes.status}; React updates UI state`,
      baseDurationMs: 9,
      status: 'err',
      httpStatus: mockRes.status,
      slideRef: 'Slides 7, 8',
      codeRef: { title: 'Express Error Middleware', snippet: S6_FAILURE_SNIPPET, activeLine: 4 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: mockRes.status, latencyMs: 58, body: mockRes.body },
      logMethod: 'POST',
      logPath: '/api/appointments',
    });
    return stream.build();
  }

  stream.push({
    from: 'mod-appointment',
    to: 'client-desktop',
    label: '201 BOOKED',
    payload: 'Express returns 201 Created; React renders booking confirmation card',
    baseDurationMs: 10,
    status: 'ok',
    httpStatus: 201,
    slideRef: 'Slide 10',
    codeRef: { title: 'Transactional Booking Service', snippet: S3_TX_SNIPPET, activeLine: 8 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: 201, latencyMs: 59, body: mockRes.body },
    changedTable: 'appointments',
    changedRowIds: [902],
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  stream.push({
    from: 'mod-appointment',
    to: 'mod-notification',
    label: 'NOTIFY',
    payload: 'Post-commit hook triggers Notification Module for SMS & email confirmation',
    baseDurationMs: 7,
    status: 'flight',
    slideRef: 'Slide 10',
    codeRef: {
      title: 'Express Middleware Pipeline',
      snippet: S3_MIDDLEWARE_SNIPPET,
      activeLine: 6,
    },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: 201, latencyMs: 66, body: mockRes.body },
    logMethod: 'EVENT',
    logPath: 'booking.confirmed',
  });

  stream.push({
    from: 'mod-notification',
    to: 'ext-comms',
    label: 'SMS SENT',
    payload: 'SMS/Email provider delivers appointment confirmation to +91-98xxx-1042',
    baseDurationMs: 14,
    status: 'ok',
    httpStatus: 200,
    slideRef: 'Slide 10',
    codeRef: {
      title: 'Express Middleware Pipeline',
      snippet: S3_MIDDLEWARE_SNIPPET,
      activeLine: 6,
    },
    requestSnapshot: reqSnap,
    responseSnapshot: {
      status: 201,
      latencyMs: 80,
      body: { ...(mockRes.body as object), notification: 'dispatched' },
    },
    logMethod: 'EXT',
    logPath: 'sms.dispatched',
  });

  return stream.build();
}

export function buildS4DoubleBookingEvents(db: InMemoryDatabase, faults: FaultConfig): SimEvent[] {
  const stream = new EventStreamBuilder('S4', db, faults);
  const app = createPractoMockApp(db);

  const reqA = {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sess_patient_7' },
    body: { slotId: 42 },
  };
  const reqB = {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sess_patient_12' },
    body: { slotId: 42 },
  };

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: 'A: SLOT 42',
    payload: 'Patient A (Desktop) & Patient B (Mobile) click slot #42 simultaneously',
    baseDurationMs: 11,
    status: 'flight',
    slideRef: 'Slide 8',
    codeRef: { title: 'Double-Booking Race Guard', snippet: S4_RACE_SNIPPET, activeLine: 2 },
    requestSnapshot: reqA,
    logMethod: 'POST',
    logPath: '/api/appointments (A & B)',
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'flight', detail: 'POST slot #42 in flight' },
      laneB: { label: 'Patient B (#12)', status: 'flight', detail: 'POST slot #42 in flight' },
    },
    parallelPacket: {
      from: 'client-mobile',
      to: 'edge-lb',
      label: 'B: SLOT 42',
      status: 'flight',
    },
  });

  stream.push({
    from: 'edge-gateway',
    to: 'api-express',
    label: 'A -> API',
    payload: 'Both requests pass requireLogin and reach Express Appointment Module',
    baseDurationMs: 9,
    status: 'flight',
    slideRef: 'Slide 8',
    codeRef: { title: 'Double-Booking Race Guard', snippet: S4_RACE_SNIPPET, activeLine: 3 },
    requestSnapshot: reqA,
    logMethod: 'RACE',
    logPath: 'A & B enter Appointment Module',
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'flight', detail: 'Entered BEGIN tx' },
      laneB: { label: 'Patient B (#12)', status: 'flight', detail: 'Entered BEGIN tx' },
    },
    parallelPacket: {
      from: 'api-express',
      to: 'mod-appointment',
      label: 'B -> MOD',
      status: 'flight',
    },
  });

  // Execute Patient A first -> wins row lock and commits 201
  const resA = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: reqA.headers,
    rawBody: { slotId: 42 },
  });

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: 'A: ROW=1',
    payload: 'Lane A acquires row lock: UPDATE ... WHERE status="free" -> rowCount=1 -> COMMIT',
    baseDurationMs: 14,
    status: 'ok',
    httpStatus: 201,
    slideRef: 'Slide 8',
    codeRef: { title: 'Double-Booking Race Guard', snippet: S4_RACE_SNIPPET, activeLine: 5 },
    requestSnapshot: reqA,
    responseSnapshot: { status: 201, latencyMs: 34, body: resA.body },
    changedTable: 'availability',
    changedRowIds: [42],
    logMethod: 'TX-A',
    logPath: 'COMMIT slot #42 (rowCount=1)',
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'ok', detail: 'rowCount=1 -> COMMIT (201)' },
      laneB: { label: 'Patient B (#12)', status: 'flight', detail: 'Waiting on row #42 lock' },
    },
  });

  // Execute Patient B second -> rowCount=0, rolls back, 409 Conflict
  const resB = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: reqB.headers,
    rawBody: { slotId: 42 },
  });

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: 'B: ROW=0',
    payload: 'Lane B unblocks, sees status="booked" -> rowCount=0 -> ROLLBACK (409 Conflict)',
    baseDurationMs: 12,
    status: 'err',
    httpStatus: 409,
    slideRef: 'Slide 8',
    codeRef: { title: 'Double-Booking Race Guard', snippet: S4_RACE_SNIPPET, activeLine: 6 },
    requestSnapshot: reqB,
    responseSnapshot: { status: 409, latencyMs: 46, body: resB.body },
    logMethod: 'TX-B',
    logPath: 'ROLLBACK slot #42 (rowCount=0)',
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'ok', detail: '201 Confirmed' },
      laneB: { label: 'Patient B (#12)', status: 'err', detail: 'rowCount=0 -> ROLLBACK (409)' },
    },
  });

  stream.push({
    from: 'api-express',
    to: 'client-desktop',
    label: 'A: 201 OK',
    payload: 'Patient A receives 201 confirmation; Patient B receives 409 Conflict',
    baseDurationMs: 11,
    status: 'ok',
    httpStatus: 201,
    slideRef: 'Slide 8',
    codeRef: { title: 'Double-Booking Race Guard', snippet: S4_RACE_SNIPPET, activeLine: 5 },
    requestSnapshot: reqA,
    responseSnapshot: { status: 201, latencyMs: 57, body: resA.body },
    changedTable: 'appointments',
    changedRowIds: [902],
    logMethod: 'POST',
    logPath: 'A=201 Created, B=409 Conflict',
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'ok', detail: '201 Confirmed (#902)' },
      laneB: { label: 'Patient B (#12)', status: 'err', detail: '409 Refreshing free slots' },
    },
    parallelPacket: {
      from: 'api-express',
      to: 'client-mobile',
      label: 'B: 409',
      status: 'err',
    },
  });

  stream.push({
    from: 'client-mobile',
    to: 'mod-search',
    label: 'B REFRESH',
    payload: 'Patient B UI automatically re-fetches /api/slots and prompts to pick slot #41 or #43',
    baseDurationMs: 10,
    status: 'flight',
    httpStatus: 200,
    slideRef: 'Slide 8',
    codeRef: { title: 'Double-Booking Race Guard', snippet: S4_RACE_SNIPPET, activeLine: 6 },
    requestSnapshot: { method: 'GET', path: '/api/slots?doctorId=101', headers: {} },
    responseSnapshot: {
      status: 200,
      latencyMs: 67,
      body: { slots: db.getSlotsByDoctor(101), uiPrompt: 'Slot #42 taken — pick another slot' },
    },
    logMethod: 'GET',
    logPath: '/api/slots?doctorId=101 (409 recovery)',
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'ok', detail: 'Slot #42 locked & booked' },
      laneB: {
        label: 'Patient B (#12)',
        status: 'err',
        detail: '409 handled cleanly; slots refreshed',
      },
    },
  });

  return stream.build();
}

export function buildS5PaymentEvents(db: InMemoryDatabase, faults: FaultConfig): SimEvent[] {
  const stream = new EventStreamBuilder('S5', db, faults);
  const app = createPractoMockApp(db, () => ({
    requirePayment: true,
    simulatePaymentFailure: faults.paymentFails,
  }));

  const reqSnap = {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sess_patient_7' },
    body: { slotId: 42, mode: 'online-pay' },
  };

  stream.push({
    from: 'client-desktop',
    to: 'api-express',
    label: 'POST + PAY',
    payload: 'Patient books consultation with upfront payment capture',
    baseDurationMs: 12,
    status: 'flight',
    slideRef: 'Slide 10',
    codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: 'HOLD #42',
    payload: 'BEGIN transaction and temporarily claim slot #42 inside uncommitted tx',
    baseDurationMs: 11,
    status: 'flight',
    slideRef: 'Slide 10',
    codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'SQL',
    logPath: 'BEGIN + UPDATE slot #42 (uncommitted)',
  });

  stream.push({
    from: 'mod-appointment',
    to: 'mod-payment',
    label: 'PAY MOD',
    payload: 'Appointment Module delegates ₹800 fee capture to Payment Module',
    baseDurationMs: 8,
    status: 'flight',
    slideRef: 'Slide 10',
    codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 4 },
    requestSnapshot: reqSnap,
    logMethod: 'PAY',
    logPath: 'paymentGateway.capture(800)',
  });

  const mockRes = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: reqSnap.headers,
    rawBody: { slotId: 42 },
  });

  if (faults.paymentFails) {
    stream.push({
      from: 'mod-payment',
      to: 'ext-payment',
      label: 'DECLINED',
      payload: 'Payment Gateway declines UPI/Card authorization',
      baseDurationMs: 18,
      status: 'err',
      httpStatus: 402,
      slideRef: 'Slide 10',
      codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 6 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 402, latencyMs: 49, body: mockRes.body },
      logMethod: 'PSP',
      logPath: 'capture declined -> 402',
    });

    stream.push({
      from: 'mod-appointment',
      to: 'db-primary',
      label: 'ROLLBACK',
      payload: 'tx.rollback() releases slot #42 back to status="free" — zero orphan locks',
      baseDurationMs: 10,
      status: 'err',
      httpStatus: 402,
      slideRef: 'Slide 10',
      codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 6 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 402, latencyMs: 59, body: mockRes.body },
      changedTable: 'availability',
      changedRowIds: [42],
      logMethod: 'SQL',
      logPath: 'ROLLBACK slot #42 -> free',
    });

    stream.push({
      from: 'api-express',
      to: 'client-desktop',
      label: '402 FAIL',
      payload: 'React informs patient payment failed and slot #42 remains available',
      baseDurationMs: 9,
      status: 'err',
      httpStatus: 402,
      slideRef: 'Slide 10',
      codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 7 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 402, latencyMs: 68, body: mockRes.body },
      logMethod: 'POST',
      logPath: '/api/appointments',
    });

    return stream.build();
  }

  stream.push({
    from: 'mod-payment',
    to: 'ext-payment',
    label: 'CAPTURED',
    payload: 'Payment Gateway captures ₹800 and returns transaction reference',
    baseDurationMs: 18,
    status: 'ok',
    httpStatus: 200,
    slideRef: 'Slide 10',
    codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 4 },
    requestSnapshot: reqSnap,
    logMethod: 'PSP',
    logPath: 'capture ok (INR 800)',
  });

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: 'COMMIT',
    payload: 'Payment + Appointment + Availability slot #42 committed atomically',
    baseDurationMs: 10,
    status: 'ok',
    httpStatus: 201,
    slideRef: 'Slide 10',
    codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 9 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: 201, latencyMs: 59, body: mockRes.body },
    changedTable: 'payments',
    changedRowIds: [502],
    logMethod: 'SQL',
    logPath: 'COMMIT slot #42 + payment #502',
  });

  stream.push({
    from: 'mod-notification',
    to: 'ext-comms',
    label: 'RECEIPT',
    payload: 'Confirmation SMS + payment receipt sent; 201 returned to React',
    baseDurationMs: 11,
    status: 'ok',
    httpStatus: 201,
    slideRef: 'Slide 10',
    codeRef: { title: 'Payment Capture + Rollback', snippet: S5_PAYMENT_SNIPPET, activeLine: 9 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: 201, latencyMs: 70, body: mockRes.body },
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  return stream.build();
}

export function buildS6FailureTourEvents(db: InMemoryDatabase, faults: FaultConfig): SimEvent[] {
  const stream = new EventStreamBuilder('S6', db, faults);
  const app = createPractoMockApp(db);

  // 1. 401 from requireLogin
  const r401 = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json' },
    rawBody: { slotId: 42 },
  });
  stream.push({
    from: 'client-desktop',
    to: 'api-express',
    label: '401 AUTH',
    payload: 'Missing session token caught by requireLogin -> 401 -> React prompts Login',
    baseDurationMs: 12,
    status: 'err',
    httpStatus: 401,
    slideRef: 'Slides 7, 12',
    codeRef: { title: 'Express Error Middleware', snippet: S6_FAILURE_SNIPPET, activeLine: 2 },
    requestSnapshot: {
      method: 'POST',
      path: '/api/appointments',
      headers: {},
      body: { slotId: 42 },
    },
    responseSnapshot: { status: 401, latencyMs: 12, body: r401.body },
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  // 2. 400 from validateSlotBody
  const r400 = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sess_patient_7' },
    rawBody: { slotId: -5 },
  });
  stream.push({
    from: 'api-express',
    to: 'client-desktop',
    label: '400 INPUT',
    payload: 'Negative slotId=-5 caught by validateSlotBody -> 400 -> React field error',
    baseDurationMs: 11,
    status: 'err',
    httpStatus: 400,
    slideRef: 'Slide 7',
    codeRef: { title: 'Express Error Middleware', snippet: S6_FAILURE_SNIPPET, activeLine: 4 },
    requestSnapshot: {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_7' },
      body: { slotId: -5 },
    },
    responseSnapshot: { status: 400, latencyMs: 11, body: r400.body },
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  // 3. 409 from DB transaction
  db.setSlotStatus(41, 'booked');
  const r409 = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sess_patient_7' },
    rawBody: { slotId: 41 },
  });
  stream.push({
    from: 'db-primary',
    to: 'client-desktop',
    label: '409 RACE',
    payload: 'Already-booked slot #41 yields rowCount=0 -> 409 -> React refreshes slot grid',
    baseDurationMs: 15,
    status: 'err',
    httpStatus: 409,
    slideRef: 'Slide 8',
    codeRef: { title: 'Express Error Middleware', snippet: S6_FAILURE_SNIPPET, activeLine: 5 },
    requestSnapshot: {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_7' },
      body: { slotId: 41 },
    },
    responseSnapshot: { status: 409, latencyMs: 15, body: r409.body },
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  // 4. 500 from errorMiddleware + Monitoring alert
  const errApp = createPractoMockApp(db, () => ({ simulateServerError: true }));
  const r500 = dispatchMockRequest(errApp, {
    method: 'POST',
    path: '/api/appointments',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sess_patient_7' },
    rawBody: { slotId: 43 },
  });
  stream.push({
    from: 'api-express',
    to: 'plat-monitoring',
    label: '500 ALERT',
    payload: 'Unhandled DB error caught by errorMiddleware -> 500 + Monitoring alert emitted',
    baseDurationMs: 14,
    status: 'err',
    httpStatus: 500,
    slideRef: 'Slide 12',
    codeRef: { title: 'Express Error Middleware', snippet: S6_FAILURE_SNIPPET, activeLine: 3 },
    requestSnapshot: {
      method: 'POST',
      path: '/api/appointments',
      headers: { Authorization: 'Bearer sess_patient_7' },
      body: { slotId: 43 },
    },
    responseSnapshot: { status: 500, latencyMs: 14, body: r500.body },
    logMethod: 'ALERT',
    logPath: '/api/appointments -> 500',
  });

  return stream.build();
}
