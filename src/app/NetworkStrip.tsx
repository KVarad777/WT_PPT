import { useSimulationStore } from '../engine/useSimulationStore';

export function NetworkStrip() {
  const networkHistory = useSimulationStore((s) => s.networkHistory);
  const inspectNetworkEntry = useSimulationStore((s) => s.inspectNetworkEntry);

  return (
    <div className="try-network-strip" aria-label="Live network requests">
      <span className="eyebrow">Network Strip (click a row to inspect)</span>
      {networkHistory.length === 0 ? (
        <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
          Interact with the app above to emit live HTTP requests.
        </span>
      ) : (
        networkHistory.map((item) => {
          const statusColor =
            item.status === 'ABORTED'
              ? 'var(--accent)'
              : item.status >= 400
                ? 'var(--coral)'
                : 'var(--mint)';
          return (
            <button
              key={item.id}
              type="button"
              className="try-net-row"
              onClick={() => inspectNetworkEntry(item.id)}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <strong style={{ color: 'var(--accent)', marginRight: 6 }}>{item.method}</strong>
                {item.path}
              </span>
              <span style={{ color: statusColor, flexShrink: 0 }}>
                {item.status} · {item.latencyMs}ms
              </span>
            </button>
          );
        })
      )}
    </div>
  );
}
