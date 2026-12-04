import { createPractoMockApp, dispatchMockRequest } from '../engine/bookingService';
import type { InMemoryDatabase } from '../engine/database';
import { EventStreamBuilder } from '../engine/eventStream';
import type { FaultConfig, SimEvent } from '../engine/types';

const S1_REACT_SNIPPET = `// Illustrative, not Practo's actual source code
const [status, setStatus] = useState<'loading'|'ready'|'empty'|'error'>('loading');
const url = \`/api/doctors?q=\${encodeURIComponent(query)}\`;
const res = await fetch(url);
const data = await res.json();
setStatus(data.doctors.length ? 'ready' : 'empty');`;

const S1_EXPRESS_SNIPPET = `// Illustrative, not Practo's actual source code
app.get('/api/doctors', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const doctors = await db.query('SELECT * FROM Doctor WHERE specialty ILIKE $1', [\`%\${q}%\`]);
    res.status(200).json({ query: q, count: doctors.length, doctors });
  } catch (err) { next(err); }
});`;

const S2_ABORT_SNIPPET = `// Illustrative, not Practo's actual source code
useEffect(() => {
  const controller = new AbortController();
  fetch(\`/api/slots?doctorId=\${doctorId}\`, { signal: controller.signal })
    .then((r) => r.json())
    .then((data) => setSlots(data.slots))
    .catch((err) => { if (err.name !== 'AbortError') setError(err); });
  return () => controller.abort(); // cancels stale Request A
}, [doctorId]);`;

export function buildS1SearchEvents(db: InMemoryDatabase, faults: FaultConfig): SimEvent[] {
  const stream = new EventStreamBuilder('S1', db, faults);
  const app = createPractoMockApp(db);
  const query = 'Cardiology';
  const encodedPath = `/api/doctors?q=${encodeURIComponent(query)}`;

  const reqSnap = {
    method: 'GET',
    path: encodedPath,
    headers: { Accept: 'application/json' },
  };

  const mockRes = dispatchMockRequest(app, {
    method: 'GET',
    path: '/api/doctors',
    query: { q: query },
    headers: reqSnap.headers,
  });

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: 'GET /doctors',
    payload: `React state sets loading=true and encodes ${encodedPath}`,
    baseDurationMs: 12,
    status: 'flight',
    slideRef: 'Slides 3, 4',
    codeRef: { title: 'React Search Component', snippet: S1_REACT_SNIPPET, activeLine: 3 },
    requestSnapshot: reqSnap,
    logMethod: 'GET',
    logPath: encodedPath,
  });

  stream.push({
    from: 'edge-lb',
    to: 'edge-tls',
    label: 'TLS 1.3',
    payload: 'Load balancer terminates TCP and passes to TLS edge',
    baseDurationMs: 8,
    status: 'flight',
    slideRef: 'Slide 3',
    codeRef: { title: 'React Search Component', snippet: S1_REACT_SNIPPET, activeLine: 4 },
    requestSnapshot: reqSnap,
    logMethod: 'TLS',
    logPath: encodedPath,
  });

  stream.push({
    from: 'edge-tls',
    to: 'edge-cache',
    label: faults.cacheHit ? 'CACHE HIT' : 'CACHE MISS',
    payload: faults.cacheHit
      ? 'Cache hit for search:Cardiology — returning cached JSON'
      : 'Cache miss for search:Cardiology — forwarding to API Gateway',
    baseDurationMs: 6,
    status: faults.cacheHit ? 'ok' : 'flight',
    httpStatus: faults.cacheHit ? 200 : undefined,
    slideRef: 'Slide 3',
    codeRef: { title: 'React Search Component', snippet: S1_REACT_SNIPPET, activeLine: 4 },
    requestSnapshot: reqSnap,
    responseSnapshot: faults.cacheHit
      ? { status: 200, latencyMs: 26, body: { source: 'edge-cache', ...(mockRes.body as object) } }
      : undefined,
    logMethod: faults.cacheHit ? 'CACHE' : 'GET',
    logPath: encodedPath,
  });

  if (faults.cacheHit) {
    stream.push({
      from: 'edge-cache',
      to: 'client-desktop',
      label: '200 CACHED',
      payload: 'React parses cached JSON and renders 2 matching Cardiology doctors',
      baseDurationMs: 10,
      status: 'ok',
      httpStatus: 200,
      slideRef: 'Slide 4',
      codeRef: { title: 'React Search Component', snippet: S1_REACT_SNIPPET, activeLine: 6 },
      requestSnapshot: reqSnap,
      responseSnapshot: {
        status: 200,
        latencyMs: 36,
        body: { source: 'edge-cache', ...(mockRes.body as object) },
      },
      logMethod: 'GET',
      logPath: encodedPath,
    });
    return stream.build();
  }

  stream.push({
    from: 'edge-cache',
    to: 'edge-gateway',
    label: 'ROUTE /api',
    payload: 'API Gateway routes GET /api/doctors to Node.js backend',
    baseDurationMs: 9,
    status: 'flight',
    slideRef: 'Slide 3',
    codeRef: { title: 'Express Search Handler', snippet: S1_EXPRESS_SNIPPET, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'GW',
    logPath: encodedPath,
  });

  stream.push({
    from: 'edge-gateway',
    to: 'api-express',
    label: 'EXPRESS',
    payload: 'Express middleware chain dispatches GET /api/doctors',
    baseDurationMs: 7,
    status: 'flight',
    slideRef: 'Slide 7',
    codeRef: { title: 'Express Search Handler', snippet: S1_EXPRESS_SNIPPET, activeLine: 2 },
    requestSnapshot: reqSnap,
    logMethod: 'MW',
    logPath: encodedPath,
  });

  stream.push({
    from: 'api-express',
    to: 'mod-search',
    label: 'SEARCH MOD',
    payload: 'Doctor Search Module reads sanitized query q="Cardiology"',
    baseDurationMs: 6,
    status: 'flight',
    slideRef: 'Slide 4',
    codeRef: { title: 'Express Search Handler', snippet: S1_EXPRESS_SNIPPET, activeLine: 4 },
    requestSnapshot: reqSnap,
    logMethod: 'MOD',
    logPath: encodedPath,
  });

  stream.push({
    from: 'mod-search',
    to: 'db-primary',
    label: 'SELECT SQL',
    payload: 'Parameterized query on Doctor JOIN Specialization',
    baseDurationMs: 14,
    status: faults.simulateServerError ? 'err' : 'flight',
    httpStatus: faults.simulateServerError ? 500 : undefined,
    slideRef: 'Slide 4',
    codeRef: { title: 'Express Search Handler', snippet: S1_EXPRESS_SNIPPET, activeLine: 5 },
    requestSnapshot: reqSnap,
    logMethod: 'SQL',
    logPath: 'SELECT Doctor WHERE specialty ILIKE $1',
  });

  if (faults.simulateServerError) {
    stream.push({
      from: 'api-express',
      to: 'client-desktop',
      label: '500 ERR',
      payload: 'Express error middleware returns 500; React enters error state',
      baseDurationMs: 12,
      status: 'err',
      httpStatus: 500,
      slideRef: 'Slide 4',
      codeRef: { title: 'Express Search Handler', snippet: S1_EXPRESS_SNIPPET, activeLine: 7 },
      requestSnapshot: reqSnap,
      responseSnapshot: {
        status: 500,
        latencyMs: 68,
        body: { error: 'INTERNAL_SERVER_ERROR', message: 'Database read timeout' },
      },
      logMethod: 'GET',
      logPath: encodedPath,
    });
    return stream.build();
  }

  stream.push({
    from: 'db-primary',
    to: 'mod-search',
    label: '2 ROWS',
    payload: 'Relational DB returns Dr. Priya Sharma & Dr. Vikram Nair',
    baseDurationMs: 9,
    status: 'ok',
    slideRef: 'Slide 4',
    codeRef: { title: 'Express Search Handler', snippet: S1_EXPRESS_SNIPPET, activeLine: 6 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: 200, latencyMs: 65, body: mockRes.body },
    logMethod: 'SQL',
    logPath: '2 rows returned',
  });

  stream.push({
    from: 'api-express',
    to: 'client-desktop',
    label: '200 JSON',
    payload: 'React renders doctor cards (ready state; empty state if count === 0)',
    baseDurationMs: 11,
    status: 'ok',
    httpStatus: 200,
    slideRef: 'Slide 4',
    codeRef: { title: 'React Search Component', snippet: S1_REACT_SNIPPET, activeLine: 6 },
    requestSnapshot: reqSnap,
    responseSnapshot: { status: 200, latencyMs: 76, body: mockRes.body },
    logMethod: 'GET',
    logPath: encodedPath,
  });

  return stream.build();
}

export function buildS2SlotAbortEvents(db: InMemoryDatabase, faults: FaultConfig): SimEvent[] {
  const stream = new EventStreamBuilder('S2', db, faults);
  const app = createPractoMockApp(db);

  const reqA = {
    method: 'GET',
    path: '/api/slots?doctorId=101',
    headers: { Accept: 'application/json' },
  };
  const reqB = {
    method: 'GET',
    path: '/api/slots?doctorId=102',
    headers: { Accept: 'application/json' },
  };

  const resA = dispatchMockRequest(app, {
    method: 'GET',
    path: '/api/slots',
    query: { doctorId: '101' },
    headers: reqA.headers,
  });
  const resB = dispatchMockRequest(app, {
    method: 'GET',
    path: '/api/slots',
    query: { doctorId: '102' },
    headers: reqB.headers,
  });

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: 'REQ A #101',
    payload: 'User selects Dr. Priya Sharma (#101); Request A leaves browser',
    baseDurationMs: 14,
    status: 'flight',
    slideRef: 'Slide 5',
    codeRef: {
      title: 'React useEffect + AbortController',
      snippet: S2_ABORT_SNIPPET,
      activeLine: 4,
    },
    requestSnapshot: reqA,
    logMethod: 'GET',
    logPath: reqA.path,
  });

  stream.push({
    from: 'edge-gateway',
    to: 'mod-search',
    label: 'A IN-FLIGHT',
    payload: 'Slow Request A reaches Doctor Search Module while user clicks Dr. Nair',
    baseDurationMs: 28,
    status: 'flight',
    slideRef: 'Slide 5',
    codeRef: {
      title: 'React useEffect + AbortController',
      snippet: S2_ABORT_SNIPPET,
      activeLine: 4,
    },
    requestSnapshot: reqA,
    logMethod: 'INFLIGHT',
    logPath: reqA.path,
  });

  stream.push({
    from: 'client-desktop',
    to: 'edge-lb',
    label: 'REQ B #102',
    payload: faults.disableAbort
      ? 'User switches to Dr. Nair (#102) — AbortController DISABLED, A stays alive'
      : 'User switches to Dr. Nair (#102) — useEffect cleanup calls controllerA.abort()',
    baseDurationMs: 10,
    status: faults.disableAbort ? 'flight' : 'aborted',
    slideRef: 'Slide 5',
    codeRef: {
      title: 'React useEffect + AbortController',
      snippet: S2_ABORT_SNIPPET,
      activeLine: faults.disableAbort ? 3 : 8,
    },
    requestSnapshot: reqB,
    logMethod: faults.disableAbort ? 'GET' : 'ABORT',
    logPath: faults.disableAbort ? reqB.path : `${reqA.path} -> AbortError`,
  });

  stream.push({
    from: 'mod-search',
    to: 'db-primary',
    label: 'SQL #102',
    payload: 'Querying free slots for Dr. Vikram Nair (#102)',
    baseDurationMs: 12,
    status: 'flight',
    slideRef: 'Slide 5',
    codeRef: {
      title: 'React useEffect + AbortController',
      snippet: S2_ABORT_SNIPPET,
      activeLine: 5,
    },
    requestSnapshot: reqB,
    logMethod: 'SQL',
    logPath: 'SELECT * FROM Availability WHERE doctor_id = 102',
  });

  stream.push({
    from: 'api-express',
    to: 'client-desktop',
    label: '200 B #102',
    payload: 'Request B resolves first: React displays Dr. Nair slot #44 (10:00 IST)',
    baseDurationMs: 11,
    status: 'ok',
    httpStatus: 200,
    slideRef: 'Slide 5',
    codeRef: {
      title: 'React useEffect + AbortController',
      snippet: S2_ABORT_SNIPPET,
      activeLine: 6,
    },
    requestSnapshot: reqB,
    responseSnapshot: { status: 200, latencyMs: 33, body: resB.body },
    logMethod: 'GET',
    logPath: reqB.path,
  });

  if (faults.disableAbort) {
    stream.push({
      from: 'api-express',
      to: 'client-desktop',
      label: 'STALE A!',
      payload:
        'RACE BUG: Late Request A (#101) arrives after B and overwrites UI with Dr. Sharma slots!',
      baseDurationMs: 22,
      status: 'err',
      httpStatus: 200,
      slideRef: 'Slide 5',
      codeRef: {
        title: 'React useEffect + AbortController',
        snippet: S2_ABORT_SNIPPET,
        activeLine: 6,
      },
      requestSnapshot: reqA,
      responseSnapshot: {
        status: 200,
        latencyMs: 97,
        body: { warning: 'STALE_OVERWRITE_BUG', ...(resA.body as object) },
      },
      logMethod: 'BUG',
      logPath: `${reqA.path} overwrote #102`,
    });
  } else {
    stream.push({
      from: 'client-desktop',
      to: 'plat-monitoring',
      label: 'CLEAN #102',
      payload: 'Aborted Request A ignored safely; UI shows strictly Dr. Nair (#102) slots',
      baseDurationMs: 8,
      status: 'ok',
      slideRef: 'Slide 5',
      codeRef: {
        title: 'React useEffect + AbortController',
        snippet: S2_ABORT_SNIPPET,
        activeLine: 7,
      },
      requestSnapshot: reqB,
      responseSnapshot: { status: 200, latencyMs: 41, body: resB.body },
      logMethod: 'UI',
      logPath: 'Only Request B rendered',
    });
  }

  return stream.build();
}
