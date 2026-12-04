import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { getNodeById } from '../scenes/architectureGraph';
import { useSimulationStore, type InspectorTab } from '../engine/useSimulationStore';
import type { DbSnapshot, SimEvent } from '../engine/types';

function highlightLine(line: string): ReactNode {
  const commentIdx = line.indexOf('//');
  const sqlCommentIdx = line.indexOf('--');
  const cut = commentIdx >= 0 ? commentIdx : sqlCommentIdx >= 0 ? sqlCommentIdx : -1;

  if (cut >= 0) {
    return (
      <>
        <span>{line.slice(0, cut)}</span>
        <span style={{ color: 'var(--muted)' }}>{line.slice(cut)}</span>
      </>
    );
  }
  return line;
}

function getStatusColor(status?: number, kind?: SimEvent['status']): string {
  if (kind === 'err' || (status !== undefined && status >= 400)) return 'var(--coral)';
  if (kind === 'ok' || (status !== undefined && status >= 200 && status < 300)) {
    return 'var(--mint)';
  }
  return 'var(--accent)';
}

export function InspectorDrawer() {
  const {
    events,
    currentStep,
    inspectorTab,
    inspectorOpen,
    selectedNodeId,
    activeTableFocus,
    setInspectorTab,
    setInspectorOpen,
    selectNode,
  } = useSimulationStore();

  if (!inspectorOpen) return null;

  const currentEvent: SimEvent | undefined = events[currentStep];
  const selectedNode = selectedNodeId ? getNodeById(selectedNodeId) : null;
  const visibleLogs = events.slice(0, currentStep + 1);

  const tabs: Array<{ id: InspectorTab; label: string }> = [
    { id: 'request', label: 'Request' },
    { id: 'response', label: 'Response' },
    { id: 'code', label: 'Code' },
    { id: 'data', label: 'Data' },
    { id: 'log', label: 'Log' },
  ];

  const db: DbSnapshot | undefined = currentEvent?.dbSnapshot;

  return (
    <motion.aside
      className="inspector-sheet"
      aria-label="Request and database inspector"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="inspector-sheet__header">
        <div>
          <span className="eyebrow">
            {currentEvent
              ? `${currentEvent.slideRef} · Step ${currentStep + 1}/${events.length}`
              : 'Inspector'}
          </span>
        </div>
        <button
          type="button"
          className="circle-btn"
          style={{ width: 28, height: 28 }}
          onClick={() => setInspectorOpen(false)}
          aria-label="Close inspector"
        >
          <X size={13} strokeWidth={1.5} />
        </button>
      </div>

      {selectedNode && (
        <div style={{ paddingBottom: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
              {selectedNode.title} · {selectedNode.slides}
            </span>
            <button
              type="button"
              className="pill-btn pill-btn--sm"
              style={{ padding: '2px 8px', fontSize: 10 }}
              onClick={() => selectNode(null)}
            >
              Clear
            </button>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--muted)' }}>
            {selectedNode.role}
          </p>
        </div>
      )}

      <div className="inspector-sheet__tabs" role="tablist" aria-label="Inspector tabs">
        {tabs.map((tab) => {
          const active = inspectorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`inspector-tab-link ${active ? 'inspector-tab-link--active' : ''}`}
              onClick={() => setInspectorTab(tab.id)}
            >
              {tab.label}
              {active && (
                <motion.span
                  layoutId="inspector-tab-underline"
                  className="inspector-tab-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="inspector-sheet__body">
        {currentEvent && (
          <div>
            <div className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
              {currentEvent.label}
            </div>
            <div style={{ fontSize: 12, color: 'var(--bone)', marginTop: 2 }}>
              {currentEvent.payload}
            </div>
          </div>
        )}

        {inspectorTab === 'request' &&
          (currentEvent?.requestSnapshot ? (
            <pre className="code-open">
              {`${currentEvent.requestSnapshot.method} ${currentEvent.requestSnapshot.path}\n\nHeaders:\n${JSON.stringify(
                currentEvent.requestSnapshot.headers,
                null,
                2,
              )}${
                currentEvent.requestSnapshot.body
                  ? `\n\nBody:\n${JSON.stringify(currentEvent.requestSnapshot.body, null, 2)}`
                  : ''
              }`}
            </pre>
          ) : (
            <p style={{ color: 'var(--muted)' }}>No HTTP request snapshot at this step.</p>
          ))}

        {inspectorTab === 'response' &&
          (currentEvent?.responseSnapshot ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="mono" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span
                  style={{
                    color: getStatusColor(
                      currentEvent.responseSnapshot.status,
                      currentEvent.status,
                    ),
                  }}
                >
                  STATUS {currentEvent.responseSnapshot.status}
                </span>
                <span style={{ color: 'var(--muted)' }}>
                  {currentEvent.responseSnapshot.latencyMs}ms
                </span>
              </div>
              <pre className="code-open">
                {JSON.stringify(currentEvent.responseSnapshot.body, null, 2)}
              </pre>
            </div>
          ) : (
            <p style={{ color: 'var(--muted)' }}>
              Response pending — request is currently in flight.
            </p>
          ))}

        {inspectorTab === 'code' && (
          <div>
            <p className="mono" style={{ margin: '0 0 8px', fontSize: 10, color: 'var(--accent)' }}>
              Illustrative, not Practo&apos;s actual source code
            </p>
            <pre className="code-open">
              {(selectedNode ? selectedNode.codeSnippet : (currentEvent?.codeRef.snippet ?? ''))
                .split('\n')
                .map((line, i) => {
                  const lineNo = i + 1;
                  const isActive = !selectedNode && currentEvent?.codeRef.activeLine === lineNo;
                  return (
                    <span
                      key={`${lineNo}-${line}`}
                      className={`code-line ${isActive ? 'code-line--active' : ''}`}
                    >
                      <span style={{ color: 'var(--muted)', marginRight: 8 }}>
                        {String(lineNo).padStart(2, '0')}
                      </span>
                      {highlightLine(line)}
                    </span>
                  );
                })}
            </pre>
          </div>
        )}

        {inspectorTab === 'data' && db && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activeTableFocus && (
              <div className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
                Focused Entity: {activeTableFocus}
              </div>
            )}

            <div>
              <div className="eyebrow" style={{ marginBottom: 4, color: 'var(--accent)' }}>
                Availability(slot)
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>id</th>
                    <th>doc</th>
                    <th>time</th>
                    <th>status</th>
                  </tr>
                </thead>
                <tbody>
                  {db.availability.map((row) => {
                    const changed =
                      currentEvent?.changedTable === 'availability' &&
                      currentEvent.changedRowIds?.includes(row.id);
                    return (
                      <tr
                        key={changed ? `${row.id}-step-${currentStep}` : row.id}
                        className={changed ? 'data-row--changed' : undefined}
                      >
                        <td>{row.id}</td>
                        <td>#{row.doctorId}</td>
                        <td>{row.slotTime}</td>
                        <td
                          style={{
                            color: row.status === 'booked' ? 'var(--accent)' : 'var(--mint)',
                          }}
                        >
                          {row.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div>
              <div className="eyebrow" style={{ marginBottom: 4, color: 'var(--accent)' }}>
                Appointment
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>id</th>
                    <th>patient</th>
                    <th>slot</th>
                    <th>status</th>
                  </tr>
                </thead>
                <tbody>
                  {db.appointments.map((row) => {
                    const changed =
                      currentEvent?.changedTable === 'appointments' &&
                      currentEvent.changedRowIds?.includes(row.id);
                    return (
                      <tr
                        key={changed ? `${row.id}-step-${currentStep}` : row.id}
                        className={changed ? 'data-row--changed' : undefined}
                      >
                        <td>{row.id}</td>
                        <td>#{row.patientId}</td>
                        <td>#{row.slotId}</td>
                        <td style={{ color: 'var(--mint)' }}>{row.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div>
              <div className="eyebrow" style={{ marginBottom: 4, color: 'var(--accent)' }}>
                Payment
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>id</th>
                    <th>appt</th>
                    <th>INR</th>
                    <th>status</th>
                  </tr>
                </thead>
                <tbody>
                  {db.payments.map((row) => {
                    const changed =
                      currentEvent?.changedTable === 'payments' &&
                      currentEvent.changedRowIds?.includes(row.id);
                    return (
                      <tr
                        key={changed ? `${row.id}-step-${currentStep}` : row.id}
                        className={changed ? 'data-row--changed' : undefined}
                      >
                        <td>{row.id}</td>
                        <td>#{row.appointmentId}</td>
                        <td>{row.amountInr}</td>
                        <td>{row.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {inspectorTab === 'log' && (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            aria-live="polite"
            aria-relevant="additions"
          >
            {visibleLogs.map((ev) => (
              <div
                key={ev.id}
                className="mono"
                style={{
                  fontSize: 11,
                  paddingLeft: 8,
                  borderLeft: `2px solid ${
                    ev.status === 'err' || ev.status === 'aborted'
                      ? 'var(--coral)'
                      : ev.status === 'ok'
                        ? 'var(--mint)'
                        : 'var(--accent)'
                  }`,
                }}
              >
                {ev.logLine}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.aside>
  );
}
