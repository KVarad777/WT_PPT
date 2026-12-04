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
  use2DFallback: boolean;
}

const ER_TABLE_META: Array<{ name: string; fields: string }> = [
  { name: 'Patient', fields: 'id (PK), name, phone' },
  { name: 'Doctor', fields: 'id (PK), name, specialization_id (FK), fee_inr' },
  { name: 'Specialization', fields: 'id (PK), name' },
  {
    name: 'Availability(slot)',
    fields: "id (PK), doctor_id (FK), slot_time, status ('free'|'booked')",
  },
  { name: 'Appointment', fields: 'id (PK), patient_id (FK), slot_id (FK UNIQUE), status' },
  { name: 'Payment', fields: 'id (PK), appointment_id (FK), amount_inr, status' },
  { name: 'Review', fields: 'id (PK), doctor_id (FK), patient_id (FK), rating (1..5)' },
];

export function DeepDivePanels({ onNavigateToBoard, use2DFallback }: DeepDivePanelsProps) {
  const jumpToScenarioStep = useSimulationStore((s) => s.jumpToScenarioStep);
  const setInspectorTab = useSimulationStore((s) => s.setInspectorTab);
  const activeTableFocus = useSimulationStore((s) => s.activeTableFocus);
  const setActiveTableFocus = useSimulationStore((s) => s.setActiveTableFocus);
  const selectNode = useSimulationStore((s) => s.selectNode);

  const seeOnBoard = (
    scenarioId: ScenarioId,
    stepIndex = 0,
    tab?: 'request' | 'code' | 'data' | 'log',
  ) => {
    jumpToScenarioStep(scenarioId, stepIndex, true);
    if (tab) setInspectorTab(tab);
    onNavigateToBoard();
  };

  // Slide 4: React Search
  const [searchQuery, setSearchQuery] = useState('Cardiology');
  const [simulateSearchErr, setSimulateSearchErr] = useState(false);
  const searchResults = useMemo(() => {
    const db = new InMemoryDatabase();
    return db.searchDoctors(searchQuery);
  }, [searchQuery]);

  // Slide 5: Slot Abort
  const [abortEnabled, setAbortEnabled] = useState(true);
  const [abortStatus, setAbortStatus] = useState(
    'Click Switch Doctor Fast to race Request A (#101) vs Request B (#102).',
  );
  const runAbortMiniDemo = () => {
    setAbortStatus(
      abortEnabled
        ? 'controllerA.abort() cancelled #101 — only Dr. Nair (#102) slots rendered.'
        : 'BUG: Abort disabled — stale #101 response arrived late and overwrote #102!',
    );
  };

  // Slide 7: Express Middleware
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

  // Slide 8: Double Booking
  const [raceLine, setRaceLine] = useState(
    'Press Simulate to race Patient A (#7) vs Patient B (#12).',
  );
  const runDoubleBookingMini = () => {
    const db = new InMemoryDatabase();
    const a = bookSlotTransactional(db, 7, 42);
    let bMsg = '201';
    try {
      bookSlotTransactional(db, 12, 42);
    } catch {
      bMsg = '409 SLOT_ALREADY_TAKEN (rowCount=0 -> ROLLBACK)';
    }
    setRaceLine(`Patient A: 201 (#${a.appointmentId}) · Patient B: ${bMsg}`);
  };

  // Slide 10: Payment Workflow
  const [payFail, setPayFail] = useState(false);

  const selectedErTable =
    ER_TABLE_META.find((t) => t.name === activeTableFocus) ?? ER_TABLE_META[3];

  return (
    <div id="deep-dives" aria-label="Slide deep dives">
      {/* Slide 4: React Search */}
      <section
        className="story-band story-band--left"
        data-district="edge"
        aria-labelledby="slide-4-h"
      >
        <div className="story-copy interactive">
          <span className="eyebrow">Slide 04 · React Search</span>
          <h2 id="slide-4-h" className="slide-headline">
            Encode the query, track four <span className="serif-italic-accent">states</span>
          </h2>
          <p className="slide-sentence">
            React encodes user input with <code>encodeURIComponent</code> before requesting{' '}
            <code>GET /api/doctors?q=…</code> and switches across loading, ready, empty, and error
            states.
          </p>
          <pre className="open-code">
            {`const url = \`/api/doctors?q=\${encodeURIComponent(query)}\`;\nsetState(data.doctors.length ? 'ready' : 'empty');`}
          </pre>
          <div className="mini-pill-row">
            <input
              type="text"
              className="mini-pill-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search specialty or doctor"
            />
            <button
              type="button"
              className={`pill-btn pill-btn--sm ${simulateSearchErr ? 'pill-btn--active' : ''}`}
              onClick={() => setSimulateSearchErr((v) => !v)}
            >
              {simulateSearchErr ? '500 Error ON' : 'Simulate 500'}
            </button>
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S1', 0, 'request')}
            >
              <span>See it on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
          <div className="mono-status-line">
            {simulateSearchErr
              ? 'STATE error -> 500 INTERNAL_SERVER_ERROR'
              : searchResults.length === 0
                ? 'STATE empty -> 0 doctors matched'
                : `STATE ready -> ${searchResults.map((d) => d.name).join(', ')}`}
          </div>
        </div>
      </section>

      {/* Slide 5: Slot Requests with Abort */}
      <section
        className="story-band story-band--right"
        data-district="clients"
        aria-labelledby="slide-5-h"
      >
        <div className="story-copy interactive">
          <span className="eyebrow">Slide 05 · Race Conditions in React</span>
          <h2 id="slide-5-h" className="slide-headline">
            Cancel stale fetches with <span className="serif-italic-accent">abort</span>
          </h2>
          <p className="slide-sentence">
            Switching doctors quickly leaves older slot fetches in flight. Returning{' '}
            <code>() =&gt; controller.abort()</code> from <code>useEffect</code> stops stale data
            from overwriting the fresh doctor&apos;s slots.
          </p>
          <pre className="open-code">
            {`useEffect(() => {\n  const c = new AbortController();\n  fetch(\`/api/slots?doctorId=\${id}\`, { signal: c.signal });\n  return () => c.abort();\n}, [id]);`}
          </pre>
          <div className="mini-pill-row">
            <button
              type="button"
              className={`pill-btn pill-btn--sm ${abortEnabled ? 'pill-btn--active' : ''}`}
              onClick={() => setAbortEnabled(true)}
            >
              Abort ON
            </button>
            <button
              type="button"
              className={`pill-btn pill-btn--sm ${!abortEnabled ? 'pill-btn--active' : ''}`}
              onClick={() => setAbortEnabled(false)}
            >
              Disable Abort
            </button>
            <button type="button" className="pill-btn pill-btn--sm" onClick={runAbortMiniDemo}>
              Switch Doctor Fast
            </button>
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S2', 2, 'code')}
            >
              <span>See it on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
          <div
            className="mono-status-line"
            style={{ color: abortStatus.includes('BUG') ? 'var(--coral)' : 'var(--mint)' }}
          >
            {abortStatus}
          </div>
        </div>
      </section>

      {/* Slide 7: Express Routes & Middleware */}
      <section
        className="story-band story-band--left"
        data-district="backend"
        aria-labelledby="slide-7-h"
      >
        <div className="story-copy interactive">
          <span className="eyebrow">Slide 07 · Express Middleware Conveyor</span>
          <h2 id="slide-7-h" className="slide-headline">
            Four gates before the <span className="serif-italic-accent">database</span>
          </h2>
          <p className="slide-sentence">
            Every booking request passes through <code>jsonParser</code> → <code>requireLogin</code>{' '}
            → <code>validateSlotBody</code> → <code>handler</code>, with errors routed cleanly to{' '}
            <code>errorMiddleware</code>.
          </p>
          <pre className="open-code">
            {`router.post('/api/appointments', jsonParser, requireLogin, validateSlotBody, handler);`}
          </pre>
          <div className="mini-pill-row">
            <button
              type="button"
              className={`pill-btn pill-btn--sm ${hasToken ? 'pill-btn--active' : ''}`}
              onClick={() => setHasToken((v) => !v)}
            >
              {hasToken ? 'Token: Valid' : 'Token: Missing'}
            </button>
            <input
              type="text"
              className="mini-pill-input"
              style={{ minWidth: 90, maxWidth: 110 }}
              value={slotInput}
              onChange={(e) => setSlotInput(e.target.value)}
              aria-label="Test slotId input"
            />
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S3', 2, 'code')}
            >
              <span>See it on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
          <div className="mono-status-line">
            HTTP {middlewareResult.status} · {middlewareResult.middlewareTrace.join(' → ')}
          </div>
        </div>
      </section>

      {/* Slide 8: Double-Booking Transaction */}
      <section
        className="story-band story-band--right"
        data-district="data"
        aria-labelledby="slide-8-h"
      >
        <div className="story-copy interactive">
          <span className="eyebrow">Slide 08 · Atomic Concurrency</span>
          <h2 id="slide-8-h" className="slide-headline">
            Two clicks, one <span className="serif-italic-accent">winner</span>
          </h2>
          <p className="slide-sentence">
            Checking availability in JavaScript races under concurrency. An atomic{' '}
            <code>UPDATE ... WHERE status=&apos;free&apos;</code> awards <code>rowCount = 1</code>{' '}
            to the first transaction and forces the second to <code>ROLLBACK</code> with 409.
          </p>
          <pre className="open-code">
            {`UPDATE Availability SET status = 'booked' WHERE id = $1 AND status = 'free';`}
          </pre>
          <div className="mini-pill-row">
            <button type="button" className="pill-btn pill-btn--sm" onClick={runDoubleBookingMini}>
              Simulate Simultaneous Click
            </button>
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S4', 2, 'data')}
            >
              <span>See it on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
          <div className="mono-status-line">{raceLine}</div>
        </div>
      </section>

      {/* Slide 10: Booking & Payment Workflow */}
      <section
        className="story-band story-band--left"
        data-district="external"
        aria-labelledby="slide-10-h"
      >
        <div className="story-copy interactive">
          <span className="eyebrow">Slide 10 · Booking &amp; Payment Lifecycle</span>
          <h2 id="slide-10-h" className="slide-headline">
            Commit or <span className="serif-italic-accent">rollback</span> together
          </h2>
          <p className="slide-sentence">
            When payment capture fails at the external gateway, the uncommitted transaction rolls
            back so slot #42 immediately returns to <code>free</code>.
          </p>
          <pre className="open-code">
            {`if (!charge.ok) { await tx.rollback(); return res.status(402).json({ error: 'PAYMENT_FAILED' }); }`}
          </pre>
          <div className="mini-pill-row">
            <button
              type="button"
              className={`pill-btn pill-btn--sm ${!payFail ? 'pill-btn--active' : ''}`}
              onClick={() => setPayFail(false)}
            >
              Capture OK
            </button>
            <button
              type="button"
              className={`pill-btn pill-btn--sm ${payFail ? 'pill-btn--active' : ''}`}
              onClick={() => setPayFail(true)}
            >
              Payment Fails
            </button>
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S5', 0, 'code')}
            >
              <span>See it on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
          <div
            className="mono-status-line"
            style={{ color: payFail ? 'var(--coral)' : 'var(--mint)' }}
          >
            {payFail
              ? '402 DECLINED -> ROLLBACK -> slot #42 remains free'
              : '200 CAPTURED -> COMMIT -> SMS confirmation dispatched'}
          </div>
        </div>
      </section>

      {/* Slide 11: ER Diagram (3D cylinder stacks + 2D fallback) */}
      <section
        className="story-band story-band--right"
        data-district="data"
        aria-labelledby="slide-11-h"
      >
        <div className="story-copy interactive" style={{ maxWidth: 620 }}>
          <span className="eyebrow">Slide 11 · Relational ER Model</span>
          <h2 id="slide-11-h" className="slide-headline">
            Seven <span className="serif-italic-accent">cylinder</span> stacks in the vault
          </h2>
          <p className="slide-sentence">
            Select any entity pill (or click a cylinder stack in the 3D Data Vault) to highlight its
            relations and inspect its primary and foreign keys.
          </p>

          <div className="mini-pill-row" style={{ justifyContent: 'flex-end' }}>
            {ER_TABLE_META.map((t) => (
              <button
                key={t.name}
                type="button"
                className={`pill-btn pill-btn--sm ${
                  selectedErTable.name === t.name ? 'pill-btn--active' : ''
                }`}
                onClick={() => {
                  setActiveTableFocus(t.name);
                  selectNode('db-primary');
                  setInspectorTab('data');
                }}
              >
                {t.name}
              </button>
            ))}
          </div>

          <pre className="open-code" style={{ width: '100%' }}>
            {`${selectedErTable.name} -> ${selectedErTable.fields}`}
          </pre>

          {use2DFallback && <ErDiagramPanel />}

          <div className="mini-pill-row">
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S3', 4, 'data')}
            >
              <span>See it on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </section>

      {/* Slide 12: Security, Testing & Monitoring */}
      <section
        className="story-band story-band--left"
        data-district="platform"
        aria-labelledby="slide-12-h"
      >
        <div className="story-copy interactive">
          <span className="eyebrow">Slide 12 · Hardening &amp; Observability</span>
          <h2 id="slide-12-h" className="slide-headline">
            Session <span className="serif-italic-accent">identity</span>, tests and alerts
          </h2>
          <p className="slide-sentence">
            Patient ID is always read from <code>req.session.userId</code>, never{' '}
            <code>req.body.patientId</code>. Automated Vitest suites verify middleware ordering,
            rollback integrity, and 409 conflicts.
          </p>
          <pre className="open-code">
            {`const patientId = req.session.userId; // never req.body.patientId`}
          </pre>
          <div className="mini-pill-row">
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              onClick={() => seeOnBoard('S6', 0, 'log')}
            >
              <span>See failure tour on the board</span>
              <ArrowUpRight size={12} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default DeepDivePanels;
