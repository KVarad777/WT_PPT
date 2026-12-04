import { createPractoMockApp, dispatchMockRequest } from './bookingService';
import type { InMemoryDatabase } from './database';
import { EventStreamBuilder } from './eventStream';
import type { MockResponse } from './router';
import type { FaultConfig, SimEvent } from './types';
import type { NodeId } from '../scene/architectureGraph';

export interface TryExecutionResult {
  response: MockResponse;
  events: SimEvent[];
  totalLatencyMs: number;
  method: 'GET' | 'POST';
  path: string;
}

export interface TryDoubleBookingResult {
  resA: MockResponse;
  resB: MockResponse;
  events: SimEvent[];
  totalLatencyMs: number;
}

const CODE_SEARCH = `// Illustrative, not Practo's actual source code
const res = await fetch(\`/api/doctors?q=\${encodeURIComponent(q)}\`);
const data = await res.json();
setDoctors(data.doctors);`;

const CODE_SLOTS = `// Illustrative, not Practo's actual source code
useEffect(() => {
  const c = new AbortController();
  fetch(\`/api/slots?doctorId=\${doctorId}&date=\${date}\`, { signal: c.signal });
  return () => c.abort();
}, [doctorId, date]);`;

const CODE_BOOK = `// Illustrative, not Practo's actual source code
router.post('/api/appointments', jsonParser, requireLogin, validateSlotBody, async (req, res) => {
  const tx = db.beginTransaction();
  const claim = tx.claimFreeSlot(req.body.slotId);
  if (claim.rowCount === 0) { tx.rollback(); return res.status(409).json({ error: 'SLOT_ALREADY_TAKEN' }); }
  tx.commit();
  res.status(201).json({ status: 'confirmed' });
});`;

export function runTrySearch(
  db: InMemoryDatabase,
  faults: FaultConfig,
  params: { query: string; city: string; mode: 'all' | 'in-clinic' | 'video' },
): TryExecutionResult {
  const stream = new EventStreamBuilder('S1', db, faults);
  const app = createPractoMockApp(db, () => ({
    simulateServerError: faults.simulateServerError,
  }));

  const qs = `q=${encodeURIComponent(params.query)}&city=${encodeURIComponent(params.city)}&mode=${params.mode}`;
  const fullPath = `/api/doctors?${qs}`;
  const reqSnap = { method: 'GET', path: fullPath, headers: { Accept: 'application/json' } };

  const response = dispatchMockRequest(app, {
    method: 'GET',
    path: '/api/doctors',
    query: { q: params.query, city: params.city, mode: params.mode },
    headers: reqSnap.headers,
  });

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: 'GET /doctors',
    payload: `Search request ${fullPath}`,
    baseDurationMs: 10,
    status: 'flight',
    slideRef: 'Try It · Slide 4',
    codeRef: { title: 'React Search Fetch', snippet: CODE_SEARCH, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'GET',
    logPath: fullPath,
  });

  stream.push({
    from: 'edge-lb',
    to: 'edge-cache',
    label: faults.cacheHit ? 'CACHE HIT' : 'CACHE MISS',
    payload: faults.cacheHit ? 'Edge cache returned cached doctors' : 'Cache miss -> forwarding',
    baseDurationMs: 7,
    status: faults.cacheHit ? 'ok' : 'flight',
    httpStatus: faults.cacheHit ? 200 : undefined,
    slideRef: 'Try It · Slide 3',
    codeRef: { title: 'React Search Fetch', snippet: CODE_SEARCH, activeLine: 2 },
    requestSnapshot: reqSnap,
    responseSnapshot: faults.cacheHit
      ? { status: 200, latencyMs: 17, body: response.body }
      : undefined,
    logMethod: 'CACHE',
    logPath: fullPath,
  });

  if (faults.cacheHit) {
    stream.push({
      from: 'edge-cache',
      to: 'client-desktop',
      label: '200 CACHED',
      payload: 'Cached doctor results rendered in app',
      baseDurationMs: 8,
      status: 'ok',
      httpStatus: 200,
      slideRef: 'Try It · Slide 4',
      codeRef: { title: 'React Search Fetch', snippet: CODE_SEARCH, activeLine: 4 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 200, latencyMs: 25, body: response.body },
      logMethod: 'GET',
      logPath: fullPath,
    });
    const events = stream.build();
    return {
      response,
      events,
      totalLatencyMs: events.reduce((sum, e) => sum + e.duration, 0),
      method: 'GET',
      path: fullPath,
    };
  }

  stream.push({
    from: 'edge-gateway',
    to: 'mod-search',
    label: 'SEARCH MOD',
    payload: 'Express dispatches GET /api/doctors to Doctor Search Module',
    baseDurationMs: 9,
    status: 'flight',
    slideRef: 'Try It · Slide 4',
    codeRef: { title: 'React Search Fetch', snippet: CODE_SEARCH, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'MOD',
    logPath: fullPath,
  });

  stream.push({
    from: 'mod-search',
    to: 'db-primary',
    label: response.status >= 400 ? `${response.status} ERR` : 'SQL SELECT',
    payload:
      response.status >= 400
        ? 'Database query failed -> 500 Internal Server Error'
        : 'Querying Doctor + Specialization tables',
    baseDurationMs: 12,
    status: response.status >= 400 ? 'err' : 'flight',
    httpStatus: response.status >= 400 ? response.status : undefined,
    slideRef: 'Try It · Slide 4',
    codeRef: { title: 'React Search Fetch', snippet: CODE_SEARCH, activeLine: 3 },
    requestSnapshot: reqSnap,
    logMethod: 'SQL',
    logPath: 'SELECT Doctor',
  });

  stream.push({
    from: response.status >= 400 ? 'api-express' : 'db-primary',
    to: 'client-desktop',
    label: response.status >= 400 ? `${response.status} FAIL` : '200 JSON',
    payload:
      response.status >= 400
        ? 'Error response returned to search UI'
        : 'Doctor rows returned to search UI',
    baseDurationMs: 10,
    status: response.status >= 400 ? 'err' : 'ok',
    httpStatus: response.status,
    slideRef: 'Try It · Slide 4',
    codeRef: { title: 'React Search Fetch', snippet: CODE_SEARCH, activeLine: 4 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: response.status, latencyMs: 48, body: response.body },
    logMethod: 'GET',
    logPath: fullPath,
  });

  const events = stream.build();
  return {
    response,
    events,
    totalLatencyMs: events.reduce((sum, e) => sum + e.duration, 0),
    method: 'GET',
    path: fullPath,
  };
}

export function runTrySlots(
  db: InMemoryDatabase,
  faults: FaultConfig,
  params: { doctorId: number; date: string; abortedPrevPath?: string },
): TryExecutionResult {
  const stream = new EventStreamBuilder('S2', db, faults);
  const app = createPractoMockApp(db, () => ({
    simulateServerError: faults.simulateServerError,
  }));

  const fullPath = `/api/slots?doctorId=${params.doctorId}&date=${params.date}`;
  const reqSnap = { method: 'GET', path: fullPath, headers: { Accept: 'application/json' } };

  const response = dispatchMockRequest(app, {
    method: 'GET',
    path: '/api/slots',
    query: { doctorId: String(params.doctorId), date: params.date },
    headers: reqSnap.headers,
  });

  if (params.abortedPrevPath) {
    stream.push({
      from: 'client-desktop',
      to: 'edge-lb',
      label: 'ABORT PREV',
      payload: `AbortController cancelled stale ${params.abortedPrevPath}`,
      baseDurationMs: 7,
      status: 'aborted',
      slideRef: 'Try It · Slide 5',
      codeRef: { title: 'Slot Fetch + AbortController', snippet: CODE_SLOTS, activeLine: 5 },
      requestSnapshot: { method: 'GET', path: params.abortedPrevPath, headers: {} },
      logMethod: 'ABORT',
      logPath: params.abortedPrevPath,
    });
  }

  stream.push({
    from: 'client-desktop',
    to: 'mod-search',
    label: `GET #${params.doctorId}`,
    payload: `Fetching slots for doctor #${params.doctorId} on ${params.date}`,
    baseDurationMs: 11,
    status: 'flight',
    slideRef: 'Try It · Slide 5',
    codeRef: { title: 'Slot Fetch + AbortController', snippet: CODE_SLOTS, activeLine: 4 },
    requestSnapshot: reqSnap,
    logMethod: 'GET',
    logPath: fullPath,
  });

  stream.push({
    from: 'mod-search',
    to: 'db-primary',
    label: 'SQL SLOTS',
    payload: 'Reading Availability(slot) rows',
    baseDurationMs: 11,
    status: response.status >= 400 ? 'err' : 'flight',
    slideRef: 'Try It · Slide 5',
    codeRef: { title: 'Slot Fetch + AbortController', snippet: CODE_SLOTS, activeLine: 4 },
    requestSnapshot: reqSnap,
    logMethod: 'SQL',
    logPath: 'SELECT Availability',
  });

  stream.push({
    from: 'api-express',
    to: 'client-desktop',
    label: response.status >= 400 ? `${response.status} ERR` : '200 SLOTS',
    payload:
      response.status >= 400
        ? 'Failed to load slots'
        : 'Fresh free/booked time chips rendered in Doctor page',
    baseDurationMs: 9,
    status: response.status >= 400 ? 'err' : 'ok',
    httpStatus: response.status,
    slideRef: 'Try It · Slide 5',
    codeRef: { title: 'Slot Fetch + AbortController', snippet: CODE_SLOTS, activeLine: 4 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: response.status, latencyMs: 31, body: response.body },
    logMethod: 'GET',
    logPath: fullPath,
  });

  const events = stream.build();
  return {
    response,
    events,
    totalLatencyMs: events.reduce((sum, e) => sum + e.duration, 0),
    method: 'GET',
    path: fullPath,
  };
}

export function runTryBooking(
  db: InMemoryDatabase,
  faults: FaultConfig,
  params: {
    patientId: number;
    clientNode?: NodeId;
    slotId: number;
    signedIn: boolean;
    requirePayment: boolean;
    amountInr: number;
  },
): TryExecutionResult {
  const clientNode: NodeId = params.clientNode ?? 'client-desktop';
  const stream = new EventStreamBuilder('S3', db, faults);

  if (faults.slotAlreadyTaken) {
    db.setSlotStatus(params.slotId, 'booked');
  }

  const app = createPractoMockApp(db, () => ({
    requirePayment: params.requirePayment,
    amountInr: params.amountInr,
    simulatePaymentFailure: faults.paymentFails,
    simulateServerError: faults.simulateServerError,
  }));

  const effectiveSignedIn = params.signedIn && !faults.notSignedIn;
  const effectiveSlotId: unknown = faults.invalidSlotId ? 'bad-slot' : params.slotId;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(effectiveSignedIn ? { Authorization: `Bearer sess_patient_${params.patientId}` } : {}),
  };

  const reqSnap = {
    method: 'POST',
    path: '/api/appointments',
    headers,
    body: { slotId: effectiveSlotId },
  };

  const response = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers,
    rawBody: { slotId: effectiveSlotId },
  });

  stream.push({
    from: clientNode,
    to: 'edge-lb',
    label: `POST #${params.slotId}`,
    payload: `Patient #${params.patientId} submits booking for slot #${params.slotId}`,
    baseDurationMs: 10,
    status: 'flight',
    slideRef: 'Try It · Slide 7',
    codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  stream.push({
    from: 'edge-lb',
    to: 'edge-tls',
    label: 'TLS 1.3',
    payload: 'Encrypted transport + session token forwarded',
    baseDurationMs: 8,
    status: 'flight',
    slideRef: 'Try It · Slide 3',
    codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'TLS',
    logPath: '/api/appointments',
  });

  stream.push({
    from: 'edge-gateway',
    to: 'api-express',
    label: response.status === 401 ? '401 AUTH' : response.status === 400 ? '400 BAD' : 'MW GATES',
    payload:
      response.status === 401
        ? 'requireLogin rejected unauthenticated request (401)'
        : response.status === 400
          ? 'validateSlotBody rejected invalid slotId (400)'
          : `Middleware trace: ${response.middlewareTrace.join(' → ')}`,
    baseDurationMs: 9,
    status: response.status === 401 || response.status === 400 ? 'err' : 'flight',
    httpStatus: response.status === 401 || response.status === 400 ? response.status : undefined,
    slideRef: 'Try It · Slide 7',
    codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 2 },
    requestSnapshot: reqSnap,
    responseSnapshot:
      response.status === 401 || response.status === 400
        ? { status: response.status, latencyMs: 27, body: response.body }
        : undefined,
    logMethod: 'MW',
    logPath: '/api/appointments',
  });

  if (response.status === 401 || response.status === 400) {
    stream.push({
      from: 'api-express',
      to: clientNode,
      label: `${response.status} ERR`,
      payload: `Returned ${response.status} to app`,
      baseDurationMs: 9,
      status: 'err',
      httpStatus: response.status,
      slideRef: 'Try It · Slide 7',
      codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 2 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: response.status, latencyMs: 36, body: response.body },
      logMethod: 'POST',
      logPath: '/api/appointments',
    });
    const events = stream.build();
    return {
      response,
      events,
      totalLatencyMs: events.reduce((sum, e) => sum + e.duration, 0),
      method: 'POST',
      path: '/api/appointments',
    };
  }

  if (params.requirePayment) {
    stream.push({
      from: 'mod-appointment',
      to: 'mod-payment',
      label: 'PAY HOLD',
      payload: `Fee ₹${params.amountInr} authorization`,
      baseDurationMs: 8,
      status: 'flight',
      slideRef: 'Try It · Slide 10',
      codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 4 },
      requestSnapshot: reqSnap,
      logMethod: 'PAY',
      logPath: 'payment.capture',
    });

    stream.push({
      from: 'mod-payment',
      to: 'ext-payment',
      label: response.status === 402 ? '402 FAIL' : 'CAPTURED',
      payload:
        response.status === 402
          ? 'Payment gateway declined -> rolling back slot claim'
          : `Captured ₹${params.amountInr}`,
      baseDurationMs: 12,
      status: response.status === 402 ? 'err' : 'ok',
      slideRef: 'Try It · Slide 10',
      codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 5 },
      requestSnapshot: reqSnap,
      logMethod: 'PSP',
      logPath: 'psp.capture',
    });
  }

  const isSuccess = response.status === 201;
  const createdApptId = isSuccess
    ? (response.body as { appointmentId: number }).appointmentId
    : undefined;

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: isSuccess ? 'TX COMMIT' : `${response.status} ROLLBACK`,
    payload: isSuccess
      ? `Committed appointment #${createdApptId} for slot #${params.slotId}`
      : `Transaction rolled back (${response.status})`,
    baseDurationMs: 13,
    status: isSuccess ? 'ok' : 'err',
    httpStatus: response.status,
    slideRef: 'Try It · Slide 8',
    codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: isSuccess ? 6 : 5 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: response.status, latencyMs: 42, body: response.body },
    changedTable: isSuccess ? 'availability' : undefined,
    changedRowIds: isSuccess ? [params.slotId] : undefined,
    logMethod: 'SQL',
    logPath: isSuccess ? `COMMIT #${params.slotId}` : `ROLLBACK ${response.status}`,
  });

  stream.push({
    from: 'mod-appointment',
    to: clientNode,
    label: isSuccess ? '201 BOOKED' : `${response.status} ERR`,
    payload: isSuccess
      ? `Confirmed appointment #${createdApptId}`
      : `App handles ${response.status}`,
    baseDurationMs: 10,
    status: isSuccess ? 'ok' : 'err',
    httpStatus: response.status,
    slideRef: 'Try It · Slide 10',
    codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: isSuccess ? 7 : 5 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: response.status, latencyMs: 52, body: response.body },
    changedTable: isSuccess ? 'appointments' : undefined,
    changedRowIds: createdApptId ? [createdApptId] : undefined,
    logMethod: 'POST',
    logPath: '/api/appointments',
  });

  if (isSuccess) {
    stream.push({
      from: 'mod-notification',
      to: 'ext-comms',
      label: 'NOTIFY',
      payload: 'Confirmation SMS/email dispatched after COMMIT',
      baseDurationMs: 10,
      status: 'ok',
      httpStatus: 201,
      slideRef: 'Try It · Slide 10',
      codeRef: { title: 'Express Booking Route', snippet: CODE_BOOK, activeLine: 7 },
      requestSnapshot: reqSnap,
      responseSnapshot: { status: 201, latencyMs: 62, body: response.body },
      logMethod: 'EXT',
      logPath: 'sms.sent',
    });
  }

  const events = stream.build();
  return {
    response,
    events,
    totalLatencyMs: events.reduce((sum, e) => sum + e.duration, 0),
    method: 'POST',
    path: '/api/appointments',
  };
}

export function runTryDoubleBooking(
  db: InMemoryDatabase,
  faults: FaultConfig,
  params: {
    slotId: number;
    patientAId: number;
    patientBId: number;
    requirePayment: boolean;
    amountInr: number;
  },
): TryDoubleBookingResult {
  const stream = new EventStreamBuilder('S4', db, faults);
  const app = createPractoMockApp(db, () => ({
    requirePayment: params.requirePayment,
    amountInr: params.amountInr,
    simulatePaymentFailure: faults.paymentFails,
    simulateServerError: faults.simulateServerError,
  }));

  const reqA = {
    method: 'POST',
    path: '/api/appointments',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer sess_patient_${params.patientAId}`,
    },
    body: { slotId: params.slotId },
  };

  const reqB = {
    method: 'POST',
    path: '/api/appointments',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer sess_patient_${params.patientBId}`,
    },
    body: { slotId: params.slotId },
  };

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: `A: #${params.slotId}`,
    payload: `Patient A & Patient B fired POST /api/appointments within 5ms for slot #${params.slotId}`,
    baseDurationMs: 10,
    status: 'flight',
    slideRef: 'Try It · Slide 8',
    codeRef: { title: 'Concurrent Booking Race', snippet: CODE_BOOK, activeLine: 4 },
    requestSnapshot: reqA,
    logMethod: 'POST',
    logPath: `/api/appointments (A & B)`,
    laneSummary: {
      laneA: { label: 'Patient A (#7)', status: 'flight', detail: 'In flight' },
      laneB: { label: 'Patient B (#12)', status: 'flight', detail: 'In flight' },
    },
    parallelPacket: {
      from: 'client-mobile',
      to: 'edge-lb',
      label: `B: #${params.slotId}`,
      status: 'flight',
    },
  });

  const resA = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: reqA.headers,
    rawBody: { slotId: params.slotId },
  });

  const resB = dispatchMockRequest(app, {
    method: 'POST',
    path: '/api/appointments',
    headers: reqB.headers,
    rawBody: { slotId: params.slotId },
  });

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: resA.status === 201 ? 'A: ROW=1' : `A: ${resA.status}`,
    payload:
      resA.status === 201
        ? `Tx A claimed slot #${params.slotId} (rowCount=1) -> COMMIT`
        : `Tx A ended with ${resA.status}`,
    baseDurationMs: 12,
    status: resA.status === 201 ? 'ok' : 'err',
    httpStatus: resA.status,
    slideRef: 'Try It · Slide 8',
    codeRef: { title: 'Concurrent Booking Race', snippet: CODE_BOOK, activeLine: 6 },
    requestSnapshot: reqA,
    responseSnapshot: { status: resA.status, latencyMs: 22, body: resA.body },
    changedTable: resA.status === 201 ? 'availability' : undefined,
    changedRowIds: resA.status === 201 ? [params.slotId] : undefined,
    logMethod: 'TX-A',
    logPath: `slot #${params.slotId} -> ${resA.status}`,
    laneSummary: {
      laneA: {
        label: 'Patient A (#7)',
        status: resA.status === 201 ? 'ok' : 'err',
        detail: `${resA.status} ${resA.status === 201 ? 'COMMIT' : 'ERR'}`,
      },
      laneB: { label: 'Patient B (#12)', status: 'flight', detail: 'Waiting on row lock' },
    },
  });

  stream.push({
    from: 'mod-appointment',
    to: 'db-primary',
    label: resB.status === 409 ? 'B: 409' : `B: ${resB.status}`,
    payload:
      resB.status === 409
        ? `Tx B saw status='booked' (rowCount=0) -> ROLLBACK -> 409`
        : `Tx B ended with ${resB.status}`,
    baseDurationMs: 11,
    status: resB.status === 201 ? 'ok' : 'err',
    httpStatus: resB.status,
    slideRef: 'Try It · Slide 8',
    codeRef: { title: 'Concurrent Booking Race', snippet: CODE_BOOK, activeLine: 5 },
    requestSnapshot: reqB,
    responseSnapshot: { status: resB.status, latencyMs: 33, body: resB.body },
    logMethod: 'TX-B',
    logPath: `slot #${params.slotId} -> ${resB.status}`,
    laneSummary: {
      laneA: {
        label: 'Patient A (#7)',
        status: resA.status === 201 ? 'ok' : 'err',
        detail: `${resA.status} Confirmed`,
      },
      laneB: {
        label: 'Patient B (#12)',
        status: resB.status === 201 ? 'ok' : 'err',
        detail: `${resB.status} ${resB.status === 409 ? 'Taken' : 'Result'}`,
      },
    },
  });

  stream.push({
    from: 'api-express',
    to: 'client-desktop',
    label: `A: ${resA.status}`,
    payload: `Responses delivered: Patient A -> ${resA.status}, Patient B -> ${resB.status}`,
    baseDurationMs: 10,
    status: resA.status === 201 ? 'ok' : 'err',
    httpStatus: resA.status,
    slideRef: 'Try It · Slide 8',
    codeRef: { title: 'Concurrent Booking Race', snippet: CODE_BOOK, activeLine: 7 },
    requestSnapshot: reqA,
    responseSnapshot: { status: resA.status, latencyMs: 43, body: resA.body },
    logMethod: 'POST',
    logPath: `A=${resA.status}, B=${resB.status}`,
    laneSummary: {
      laneA: {
        label: 'Patient A (#7)',
        status: resA.status === 201 ? 'ok' : 'err',
        detail: `${resA.status} Confirmed`,
      },
      laneB: {
        label: 'Patient B (#12)',
        status: resB.status === 201 ? 'ok' : 'err',
        detail: `${resB.status} Pick another`,
      },
    },
    parallelPacket: {
      from: 'api-express',
      to: 'client-mobile',
      label: `B: ${resB.status}`,
      status: resB.status === 201 ? 'ok' : 'err',
    },
  });

  const events = stream.build();
  return {
    resA,
    resB,
    events,
    totalLatencyMs: events.reduce((sum, e) => sum + e.duration, 0),
  };
}
