import { useSimulationStore } from '../engine/useSimulationStore';
import type { FaultConfig } from '../engine/types';

const TRY_FAULTS: Array<{ key: keyof FaultConfig; label: string }> = [
  { key: 'cacheHit', label: 'Cache hit' },
  { key: 'slowNetwork', label: 'Network slow' },
  { key: 'simulateServerError', label: 'Server error (5xx)' },
  { key: 'paymentFails', label: 'Payment fails' },
  { key: 'notSignedIn', label: 'Signed out (401)' },
  { key: 'slotAlreadyTaken', label: 'Slot pre-taken (409)' },
];

export function TryFaultPanel() {
  const faults = useSimulationStore((s) => s.faults);
  const toggleFault = useSimulationStore((s) => s.toggleFault);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span className="eyebrow">Fault Injection (highlights 3D node)</span>
      <div className="mini-pill-row" role="group" aria-label="Try-it fault toggles">
        {TRY_FAULTS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`pill-btn pill-btn--sm ${faults[f.key] ? 'pill-btn--active' : ''}`}
            aria-pressed={faults[f.key]}
            onClick={() => toggleFault(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
