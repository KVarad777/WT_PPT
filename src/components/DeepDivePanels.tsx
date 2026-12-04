import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { InMemoryDatabase } from '../engine/database';
import {
  bookSlotTransactional,
  createPractoMockApp,
  dispatchMockRequest,
} from '../engine/bookingService';
import { useSimulationStore } from '../engine/useSimulationStore';
import type { ScenarioId } from '../engine/types';
import { ErDiagramPanel } from './ErDiagramPanel';

interface DeepDivePanelsProps {
  onNavigateToBoard: () => void;
}

export function DeepDivePanels({ onNavigateToBoard }: DeepDivePanelsProps) {
  const jumpToScenarioStep = useSimulationStore((s) => s.jumpToScenarioStep);
  const setInspectorTab = useSimulationStore((s) => s.setInspectorTab);

  const seeOnBoard = (
    scenarioId: ScenarioId,
    stepIndex = 0,
    tab?: 'request' | 'code' | 'data' | 'log',
  ) => {
    jumpToScenarioStep(scenarioId, stepIndex, true);
    if (tab) setInspectorTab(tab);
    onNavigateToBoard();
  };

  // Mini-demo 1: Slide 4 React Search
  const [searchQuery, setSearchQuery] = useState('Cardiology');
  const [simulateSearchErr, setSimulateSearchErr] = useState(false);
  const searchResults = useMemo(() => {
    const db = new InMemoryDatabase();
    return db.searchDoctors(searchQuery);
  }, [searchQuery]);

  // Mini-demo 2: Slide 5 Slot Abort
  const [abortEnabled, setAbortEnabled] = useState(true);
  const [abortLog, setAbortLog] = useState<string[]>([
    'Select a doctor switch mode to simulate overlapping fetch requests.',
  ]);
  const runAbortMiniDemo = () => {
    if (abortEnabled) {
      setAbortLog([
        '1. Fetch A (?doctorId=101) started',
        '2. User switched to #102 -> useEffect cleanup called controllerA.abort()',
        '3. Fetch B (?doctorId=102) resolved 200 OK -> ONLY Dr. Nair slots rendered',
      ]);
    } else {
      setAbortLog([
        '1. Fetch A (?doctorId=101) started (slow)',
        '2. Fetch B (?doctorId=102) resolved 200 OK -> Dr. Nair rendered',
        '3. BUG: Late Fetch A resolved after B and overwrote UI with Dr. Sharma slots!',
      ]);
    }
  };

  // Mini-demo 3: Slide 7 Express Middleware
  const [hasToken, setHasToken] = useState(true);
  const [slotInput, setSlotInput] = useState('42');
  const middlewareResult = useMemo(() => {
    const db = new InMemoryDatabase();
    const app = createPractoMockApp(db);
    const parsedSlot = /^\d+$/.test(slotInput.trim()) ? Number(slotInput.trim()) : slotInput;
    return dispatchMockRequest(app, {
      method: 'POST',
      path: '/api/appointments',
      headers: hasToken ? { Authorization: 'Bearer sess_patient_7' } : {},
      rawBody: { slotId: parsedSlot },
    });
  }, [hasToken, slotInput]);

  // Mini-demo 4: Slide 8 Double Booking Race
  const [raceOutcomes, setRaceOutcomes] = useState<
    Array<{ lane: string; status: number; msg: string }>
  >([]);
  const runDoubleBookingMini = () => {
    const db = new InMemoryDatabase();
    const out: Array<{ lane: string; status: number; msg: string }> = [];
    try {
      const a = bookSlotTransactional(db, 7, 42);
      out.push({ lane: 'Patient A (#7)', status: 201, msg: `COMMIT appt #${a.appointmentId}` });
    } catch {
      out.push({ lane: 'Patient A (#7)', status: 409, msg: 'ROLLBACK' });
    }
    try {
      const b = bookSlotTransactional(db, 12, 42);
      out.push({ lane: 'Patient B (#12)', status: 201, msg: `COMMIT appt #${b.appointmentId}` });
    } catch {
      out.push({ lane: 'Patient B (#12)', status: 409, msg: 'rowCount=0 -> ROLLBACK -> 409' });
    }
    setRaceOutcomes(out);
  };

  // Mini-demo 5: Slide 10 Payment Workflow
  const [payFail, setPayFail] = useState(false);

  return (
    <section id="deep-dives" className="section-border" aria-labelledby="deep-dives-heading">
      <div className="section-container">
        <div className="deep-dives-header">
          <p className="eyebrow">Slides 04 – 12 · Technical Deep Dives</p>
          <h2 id="deep-dives-heading" className="deep-dives-header__title">
            Every slide concept backed by live state
          </h2>
        </div>

        <div className="deep-dive-stack">
          {/* Slide 4: React Search */}
          <article className="deep-panel" aria-labelledby="panel-s4">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 04 · React Search</span>
              <h3 id="panel-s4" className="deep-panel__title">
                Query encoding and four explicit UI states
              </h3>
              <p className="deep-panel__copy">
                React encodes user input with <code>encodeURIComponent</code> before requesting{' '}
                <code>GET /api/doctors?q=…</code> and switches cleanly across loading, ready, empty,
                and error states.
              </p>
              <ul className="deep-panel__points">
                <li>Safe URL encoding prevents broken query strings for spaces or symbols.</li>
                <li>Optional edge cache short-circuits repeated specialty searches.</li>
              </ul>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S1', 0, 'request')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <div className="mini-demo-bar">
                <input
                  type="text"
                  className="mini-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search specialty or doctor"
                  placeholder="Try Cardiology, Dermatology, or XYZ"
                />
                <button
                  type="button"
                  className={`fault-chip ${simulateSearchErr ? 'fault-chip--active' : ''}`}
                  onClick={() => setSimulateSearchErr((v) => !v)}
                >
                  {simulateSearchErr ? '500 Error ON' : 'Simulate 500'}
                </button>
              </div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
                GET /api/doctors?q={encodeURIComponent(searchQuery)}
              </div>
              <div className="mini-card-list">
                {simulateSearchErr ? (
                  <div className="mini-row mini-row--err">
                    <span>UI State: error</span>
                    <span className="mono">500 INTERNAL_SERVER_ERROR</span>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="mini-row mini-row--accent">
                    <span>UI State: empty</span>
                    <span className="mono">0 doctors matched</span>
                  </div>
                ) : (
                  searchResults.map((d) => (
                    <div key={d.id} className="mini-row mini-row--ok">
                      <span>
                        {d.name} ({d.specialization})
                      </span>
                      <span className="mono">₹{d.feeInr}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </article>

          {/* Slide 5: Slot Requests with Abort */}
          <article className="deep-panel" aria-labelledby="panel-s5">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 05 · Race Conditions in React</span>
              <h3 id="panel-s5" className="deep-panel__title">
                Slot requests with AbortController cleanup
              </h3>
              <p className="deep-panel__copy">
                Switching doctors or dates rapidly leaves older HTTP requests in flight. Returning{' '}
                <code>() =&gt; controller.abort()</code> from <code>useEffect</code> prevents stale
                responses from overwriting newer UI state.
              </p>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S2', 2, 'code')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <div className="mini-demo-bar">
                <button
                  type="button"
                  className={`fault-chip ${abortEnabled ? 'fault-chip--active' : ''}`}
                  onClick={() => setAbortEnabled(true)}
                >
                  AbortController ON
                </button>
                <button
                  type="button"
                  className={`fault-chip ${!abortEnabled ? 'fault-chip--active' : ''}`}
                  onClick={() => setAbortEnabled(false)}
                >
                  Disable Abort (Bug)
                </button>
                <button type="button" className="btn btn--sm" onClick={runAbortMiniDemo}>
                  Switch Doctor Fast
                </button>
              </div>
              <div className="mini-card-list">
                {abortLog.map((line, i) => (
                  <div
                    key={line}
                    className={`mini-row ${
                      line.includes('BUG')
                        ? 'mini-row--err'
                        : i === abortLog.length - 1
                          ? 'mini-row--ok'
                          : ''
                    }`}
                  >
                    <span className="mono">{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* Slide 7: Express Routes & Middleware */}
          <article className="deep-panel" aria-labelledby="panel-s7">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 07 · Express Pipeline</span>
              <h3 id="panel-s7" className="deep-panel__title">
                Ordered middleware chain and central error handler
              </h3>
              <p className="deep-panel__copy">
                Requests flow strictly through <code>jsonParser</code> → <code>requireLogin</code> →{' '}
                <code>validateSlotBody</code> → <code>handler</code>, with any thrown error routed
                to <code>errorMiddleware</code>.
              </p>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S3', 2, 'code')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <div className="mini-demo-bar">
                <button
                  type="button"
                  className={`fault-chip ${hasToken ? 'fault-chip--active' : ''}`}
                  onClick={() => setHasToken((v) => !v)}
                >
                  {hasToken ? 'Session Token: Valid' : 'Session Token: Missing'}
                </button>
                <input
                  type="text"
                  className="mini-input"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  aria-label="Test slotId input"
                  style={{ maxWidth: 110 }}
                />
              </div>
              <div className="mini-row mini-row--accent">
                <span className="mono">Trace</span>
                <span className="mono">{middlewareResult.middlewareTrace.join(' → ')}</span>
              </div>
              <div
                className={`mini-row ${
                  middlewareResult.status < 300 ? 'mini-row--ok' : 'mini-row--err'
                }`}
              >
                <span className="mono">HTTP {middlewareResult.status}</span>
                <span className="mono">{JSON.stringify(middlewareResult.body)}</span>
              </div>
            </div>
          </article>

          {/* Slide 8: Double-Booking Transaction */}
          <article className="deep-panel" aria-labelledby="panel-s8">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 08 · Concurrency Control</span>
              <h3 id="panel-s8" className="deep-panel__title">
                Atomic UPDATE prevents double-booking slot #42
              </h3>
              <p className="deep-panel__copy">
                Checking availability in JavaScript before updating creates a TOCTOU race. Instead,
                <code>
                  UPDATE Availability SET status=&apos;booked&apos; WHERE id=$1 AND
                  status=&apos;free&apos;
                </code>{' '}
                claims the row atomically under a database lock.
              </p>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S4', 2, 'data')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <div className="mini-demo-bar">
                <button type="button" className="btn btn--sm" onClick={runDoubleBookingMini}>
                  Simulate Simultaneous Click on Slot #42
                </button>
              </div>
              <div className="mini-card-list">
                {raceOutcomes.length === 0 ? (
                  <div className="mini-row">
                    <span className="mono" style={{ color: 'var(--muted)' }}>
                      Click above to race Patient A (#7) and Patient B (#12)
                    </span>
                  </div>
                ) : (
                  raceOutcomes.map((r) => (
                    <div
                      key={r.lane}
                      className={`mini-row ${r.status === 201 ? 'mini-row--ok' : 'mini-row--err'}`}
                    >
                      <span className="mono">{r.lane}</span>
                      <span className="mono">
                        {r.status} · {r.msg}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </article>

          {/* Slide 10: Booking & Payment Workflow */}
          <article className="deep-panel" aria-labelledby="panel-s10">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 10 · End-to-End Booking Workflow</span>
              <h3 id="panel-s10" className="deep-panel__title">
                Slot hold, optional payment capture, and notifications
              </h3>
              <p className="deep-panel__copy">
                When upfront payment is enabled, the gateway capture happens inside the booking
                lifecycle. A declined payment triggers <code>ROLLBACK</code> so the slot never stays
                stuck in <code>booked</code>.
              </p>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S5', 0, 'code')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <div className="mini-demo-bar">
                <button
                  type="button"
                  className={`fault-chip ${!payFail ? 'fault-chip--active' : ''}`}
                  onClick={() => setPayFail(false)}
                >
                  Gateway: Capture OK
                </button>
                <button
                  type="button"
                  className={`fault-chip ${payFail ? 'fault-chip--active' : ''}`}
                  onClick={() => setPayFail(true)}
                >
                  Gateway: Payment Fails
                </button>
              </div>
              <div className="mini-card-list">
                <div className="mini-row mini-row--accent">
                  <span className="mono">1. BEGIN + Hold Slot #42</span>
                  <span className="mono">uncommitted</span>
                </div>
                <div className={`mini-row ${payFail ? 'mini-row--err' : 'mini-row--ok'}`}>
                  <span className="mono">2. Payment Gateway Capture (₹800)</span>
                  <span className="mono">{payFail ? '402 DECLINED' : '200 CAPTURED'}</span>
                </div>
                <div className={`mini-row ${payFail ? 'mini-row--err' : 'mini-row--ok'}`}>
                  <span className="mono">3. Transaction Resolution</span>
                  <span className="mono">
                    {payFail ? 'ROLLBACK -> slot #42 free' : 'COMMIT -> SMS + Email sent'}
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* Slide 11: ER Diagram */}
          <article className="deep-panel" aria-labelledby="panel-s11">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 11 · Relational Schema</span>
              <h3 id="panel-s11" className="deep-panel__title">
                Seven normalized tables backing the booking engine
              </h3>
              <p className="deep-panel__copy">
                Foreign keys and unique constraints on <code>Appointment.slot_id</code> guarantee
                referential integrity even under concurrent requests. Click any entity on the right
                to inspect its keys.
              </p>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S3', 4, 'data')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <ErDiagramPanel />
            </div>
          </article>

          {/* Slide 12: Security, Testing & Monitoring */}
          <article className="deep-panel" aria-labelledby="panel-s12">
            <div className="deep-panel__left">
              <span className="eyebrow">Slide 12 · Hardening &amp; Observability</span>
              <h3 id="panel-s12" className="deep-panel__title">
                Security boundaries, automated tests, and structured logs
              </h3>
              <p className="deep-panel__copy">
                Patient identity is always derived from the verified session, never trusted from
                <code>req.body.patientId</code>. Automated Vitest suites verify middleware ordering,
                transaction rollback, and 409 conflicts.
              </p>
              <div className="deep-panel__cta">
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => seeOnBoard('S6', 0, 'log')}
                >
                  <span>See it on the board</span>
                  <ArrowUpRight size={13} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="deep-panel__right">
              <div className="mini-card-list">
                <div className="mini-row mini-row--ok">
                  <span className="mono">TLS 1.3 + Session Auth</span>
                  <span className="mono">401 on missing token</span>
                </div>
                <div className="mini-row mini-row--ok">
                  <span className="mono">Server-Side Ownership</span>
                  <span className="mono">req.session.userId only</span>
                </div>
                <div className="mini-row mini-row--accent">
                  <span className="mono">Structured Logs &amp; Alerts</span>
                  <span className="mono">method · path · status · ms</span>
                </div>
                <div className="mini-row mini-row--ok">
                  <span className="mono">Vitest Engine Suite</span>
                  <span className="mono">middleware · tx · 409</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export default DeepDivePanels;
