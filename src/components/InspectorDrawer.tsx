import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Code2, Database, FileJson, Terminal } from 'lucide-react';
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
  if (kind === 'err' || (status !== undefined && status >= 400)) return 'var(--status-err)';
  if (kind === 'ok' || (status !== undefined && status >= 200 && status < 300)) {
    return 'var(--status-ok)';
  }
  return 'var(--status-flight)';
}

export function InspectorDrawer() {
  const {
    events,
    currentStep,
    inspectorTab,
    inspectorOpen,
    selectedNodeId,
    setInspectorTab,
    setInspectorOpen,
    selectNode,
  } = useSimulationStore();

  const currentEvent: SimEvent | undefined = events[currentStep];
  const selectedNode = selectedNodeId ? getNodeById(selectedNodeId) : null;
  const visibleLogs = events.slice(0, currentStep + 1);

  if (!inspectorOpen) {
    return (
      <aside className="inspector inspector--collapsed" aria-label="Inspector collapsed">
        <div className="inspector__top" style={{ justifyContent: 'center', padding: '10px 4px' }}>
          <button
            type="button"
            className="hud-btn"
            style={{ padding: '4px' }}
            onClick={() => setInspectorOpen(true)}
            aria-label="Expand inspector"
            title="Expand inspector"
          >
            <ChevronLeft size={15} strokeWidth={1.5} />
          </button>
        </div>
      </aside>
    );
  }

  const tabs: Array<{ id: InspectorTab; label: string }> = [
    { id: 'request', label: 'Request' },
    { id: 'response', label: 'Response' },
    { id: 'code', label: 'Code' },
    { id: 'data', label: 'Data' },
    { id: 'log', label: 'Log' },
  ];

  const db: DbSnapshot | undefined = currentEvent?.dbSnapshot;

  return (
    <aside className="inspector" aria-label="Request and database inspector">
      <div className="inspector__top">
        <div>
          <span className="eyebrow">Inspector</span>
          <div className="mono" style={{ fontSize: 11, color: 'var(--text)' }}>
            {currentEvent
              ? `${currentEvent.slideRef} · Step ${currentStep + 1}/${events.length}`
              : 'Idle'}
          </div>
        </div>
        <button
          type="button"
          className="hud-btn"
          onClick={() => setInspectorOpen(false)}
          aria-label="Collapse inspector"
        >
          <ChevronRight size={14} strokeWidth={1.5} />
        </button>
      </div>

      {selectedNode && (
        <div
          style={{
            padding: '10px 12px',
            borderBottom: '1px solid var(--hairline)',
            background: 'var(--raised)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
              NODE · {selectedNode.title} ({selectedNode.slides})
            </span>
            <button
              type="button"
              className="dock-tab"
              onClick={() => selectNode(null)}
              aria-label="Clear selected node"
            >
              Clear
            </button>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--muted)' }}>
            {selectedNode.role}
          </p>
        </div>
      )}

      <div className="inspector__tabs" role="tablist" aria-label="Inspector tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={inspectorTab === tab.id}
            className={`inspector__tab ${inspectorTab === tab.id ? 'inspector__tab--active' : ''}`}
            onClick={() => setInspectorTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="inspector__body">
        {currentEvent && (
          <div
            style={{
              padding: '8px 10px',
              border: '1px solid var(--hairline)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg)',
            }}
          >
            <div className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
              {currentEvent.label}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text)', marginTop: 2 }}>
              {currentEvent.payload}
            </div>
          </div>
        )}

        {inspectorTab === 'request' && (
          <div>
            <div
              className="eyebrow"
              style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}
            >
              <FileJson size={13} strokeWidth={1.5} color="var(--accent)" />
              <span>HTTP Request</span>
            </div>
            {currentEvent?.requestSnapshot ? (
              <pre className="code-block">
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
            )}
          </div>
        )}

        {inspectorTab === 'response' && (
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              HTTP Response
            </div>
            {currentEvent?.responseSnapshot ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  className="mono"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    border: '1px solid var(--hairline)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg)',
                  }}
                >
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
                <pre className="code-block">
                  {JSON.stringify(currentEvent.responseSnapshot.body, null, 2)}
                </pre>
              </div>
            ) : (
              <p style={{ color: 'var(--muted)' }}>
                Response pending — request is currently in flight.
              </p>
            )}
          </div>
        )}

        {inspectorTab === 'code' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
                gap: 8,
              }}
            >
              <span className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Code2 size={13} strokeWidth={1.5} color="var(--accent)" />
                <span>
                  {selectedNode ? selectedNode.title : (currentEvent?.codeRef.title ?? 'Code')}
                </span>
              </span>
            </div>
            <p className="mono" style={{ margin: '0 0 8px', fontSize: 10, color: 'var(--accent)' }}>
              Illustrative, not Practo&apos;s actual source code
            </p>
            <pre className="code-block">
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Database size={13} strokeWidth={1.5} color="var(--accent)" />
              <span>Live Relational Tables</span>
            </div>

            <div className="data-table-wrap">
              <div className="data-table-title">Availability(slot)</div>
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
                            color: row.status === 'booked' ? 'var(--accent)' : 'var(--status-ok)',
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

            <div className="data-table-wrap">
              <div className="data-table-title">Appointment</div>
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
                        <td style={{ color: 'var(--status-ok)' }}>{row.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="data-table-wrap">
              <div className="data-table-title">Payment</div>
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
          <div>
            <div
              className="eyebrow"
              style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}
            >
              <Terminal size={13} strokeWidth={1.5} color="var(--accent)" />
              <span>Event Stream Log</span>
            </div>
            <div className="log-list" aria-live="polite" aria-relevant="additions">
              {visibleLogs.map((ev) => (
                <div
                  key={ev.id}
                  className={`log-entry log-entry--${ev.status === 'aborted' ? 'err' : ev.status}`}
                >
                  {ev.logLine}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
