import { useSimulationStore } from '../engine/useSimulationStore';

export function DatabaseViewer() {
  const {
    liveDbSnapshot,
    events,
    currentStep,
    setActiveTableFocus,
    selectNode,
    setInspectorTab,
    resetDemoData,
  } = useSimulationStore();

  const currentEvent = events[currentStep];

  const focusTable = (tableName: string) => {
    setActiveTableFocus(tableName);
    selectNode('db-primary');
    setInspectorTab('data');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="mono" style={{ fontSize: 11, fontWeight: 500 }}>
          LIVE IN-MEMORY POSTGRESQL MOCK (click a row to focus 3D cylinder)
        </span>
        <button type="button" className="try-pill" onClick={resetDemoData}>
          Reset demo data
        </button>
      </div>

      <div>
        <div className="mono" style={{ fontSize: 10, fontWeight: 600, marginBottom: 4 }}>
          Patient
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>id</th>
              <th>name</th>
              <th>phone</th>
            </tr>
          </thead>
          <tbody>
            {liveDbSnapshot.patients.map((p) => (
              <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => focusTable('Patient')}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>{p.phone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <div className="mono" style={{ fontSize: 10, fontWeight: 600, marginBottom: 4 }}>
          Doctor
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>id</th>
              <th>name</th>
              <th>city</th>
              <th>fee</th>
            </tr>
          </thead>
          <tbody>
            {liveDbSnapshot.doctors.map((d) => (
              <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => focusTable('Doctor')}>
                <td>{d.id}</td>
                <td>{d.name}</td>
                <td>{d.city}</td>
                <td>₹{d.feeInr}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <div className="mono" style={{ fontSize: 10, fontWeight: 600, marginBottom: 4 }}>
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
            {liveDbSnapshot.availability.map((s) => {
              const changed =
                currentEvent?.changedTable === 'availability' &&
                currentEvent.changedRowIds?.includes(s.id);
              return (
                <tr
                  key={changed ? `${s.id}-${currentStep}` : s.id}
                  className={changed ? 'data-row--changed' : undefined}
                  style={{ cursor: 'pointer' }}
                  onClick={() => focusTable('Availability(slot)')}
                >
                  <td>{s.id}</td>
                  <td>#{s.doctorId}</td>
                  <td>{s.slotTime}</td>
                  <td>{s.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <div className="mono" style={{ fontSize: 10, fontWeight: 600, marginBottom: 4 }}>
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
            {liveDbSnapshot.appointments.map((a) => {
              const changed =
                currentEvent?.changedTable === 'appointments' &&
                currentEvent.changedRowIds?.includes(a.id);
              return (
                <tr
                  key={changed ? `${a.id}-${currentStep}` : a.id}
                  className={changed ? 'data-row--changed' : undefined}
                  style={{ cursor: 'pointer' }}
                  onClick={() => focusTable('Appointment')}
                >
                  <td>{a.id}</td>
                  <td>#{a.patientId}</td>
                  <td>#{a.slotId}</td>
                  <td>{a.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <div className="mono" style={{ fontSize: 10, fontWeight: 600, marginBottom: 4 }}>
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
            {liveDbSnapshot.payments.map((pay) => (
              <tr key={pay.id} style={{ cursor: 'pointer' }} onClick={() => focusTable('Payment')}>
                <td>{pay.id}</td>
                <td>#{pay.appointmentId}</td>
                <td>{pay.amountInr}</td>
                <td>{pay.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
