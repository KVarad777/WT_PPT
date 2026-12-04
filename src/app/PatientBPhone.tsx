import { useSimulationStore } from '../engine/useSimulationStore';

export function PatientBPhone() {
  const {
    slots,
    selectedSlotId,
    patientBSlotId,
    patientBResult,
    bookingLoading,
    setPatientBSlotId,
    executeBookBothAtOnce,
  } = useSimulationStore();

  const chosenSlotId = patientBSlotId ?? selectedSlotId ?? slots[0]?.id ?? 42;

  return (
    <div
      className="try-device-frame try-device-frame--patient-b"
      aria-label="Patient B mirrored mobile phone"
    >
      <div className="try-device-header">
        <div>
          <span className="mono" style={{ fontSize: 10, textTransform: 'uppercase' }}>
            Patient B (#12) · Mobile Client
          </span>
          <div style={{ fontSize: 12, fontWeight: 500 }}>Concurrent Race Simulator</div>
        </div>
        <span className="mono" style={{ fontSize: 10 }}>
          SLOT #{chosenSlotId}
        </span>
      </div>

      <div className="try-slot-grid">
        {slots.map((sl) => (
          <button
            key={sl.id}
            type="button"
            disabled={sl.status === 'booked'}
            className={`try-slot-chip ${chosenSlotId === sl.id ? 'try-slot-chip--selected' : ''}`}
            onClick={() => setPatientBSlotId(sl.id)}
          >
            {sl.slotTime} (#{sl.id})
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          className="try-pill try-pill--accent"
          disabled={bookingLoading}
          onClick={() => executeBookBothAtOnce()}
        >
          {bookingLoading ? 'Racing…' : 'Book both at once'}
        </button>
        <span className="mono" style={{ fontSize: 10 }}>
          Fires A (#7) &amp; B (#12) within 5ms
        </span>
      </div>

      {patientBResult && (
        <div
          className="mono"
          style={{
            fontSize: 11,
            padding: '6px 10px',
            borderRadius: 999,
            background: '#0A0A0A',
            color: patientBResult.status === 201 ? '#6EE7B7' : '#FF6B4A',
          }}
        >
          HTTP {patientBResult.status}: {patientBResult.message}
        </div>
      )}
    </div>
  );
}
