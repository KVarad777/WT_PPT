import { useEffect, useRef } from 'react';
import { getDemoDates } from '../engine/database';
import { useSimulationStore } from '../engine/useSimulationStore';
import type { TryScreen } from '../engine/types';
import { PatientBPhone } from './PatientBPhone';
import { TryFaultPanel } from './TryFaultPanel';
import { NetworkStrip } from './NetworkStrip';
import { DatabaseViewer } from './DatabaseViewer';
import { PresenterBar } from './PresenterBar';

const SCREENS: Array<{ id: TryScreen; label: string }> = [
  { id: 'search', label: '1. Search' },
  { id: 'doctor', label: '2. Doctor' },
  { id: 'confirm', label: '3. Confirm' },
  { id: 'result', label: '4. Result' },
  { id: 'database', label: 'Database' },
];

export function MockBookingApp() {
  const {
    appScreen,
    query,
    city,
    consultMode,
    searchLoading,
    searchError,
    doctors,
    selectedDoctorId,
    selectedDate,
    slotsLoading,
    abortedChip,
    slots,
    selectedSlotId,
    signedIn,
    bookingLoading,
    bookingResult,
    liveDbSnapshot,
    patientBEnabled,
    faults,
    presenterActive,
    setAppScreen,
    setSearchFilters,
    executeSearch,
    selectDoctorAndFetchSlots,
    selectSlotForConfirm,
    setSignedIn,
    executeBooking,
    toggleFault,
    togglePatientB,
    cancelMyAppointment,
    resetDemoData,
    setPresenterActive,
    advancePresenterStep,
  } = useSimulationStore();

  const debounceRef = useRef<number | null>(null);

  const triggerDebouncedSearch = (nextPatch: {
    query?: string;
    city?: string;
    consultMode?: 'all' | 'in-clinic' | 'video';
  }) => {
    setSearchFilters(nextPatch);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      executeSearch();
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const selectedDoctor =
    doctors.find((d) => d.id === selectedDoctorId) ??
    liveDbSnapshot.doctors.find((d) => d.id === selectedDoctorId) ??
    liveDbSnapshot.doctors[0];

  const dates = getDemoDates();
  const patientAppointments = liveDbSnapshot.appointments.filter((a) => a.patientId === 7);

  return (
    <div className="try-shell" aria-label="Interactive mock booking app">
      <div className="try-topbar">
        <div>
          <span className="eyebrow">Try It Mode · Live Stack Driver</span>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            Every click emits real requests through the mock Express router &amp; DB into the 3D
            scene.
          </div>
        </div>
        <div className="mini-pill-row">
          <button
            type="button"
            className={`pill-btn pill-btn--sm ${patientBEnabled ? 'pill-btn--active' : ''}`}
            onClick={() => togglePatientB()}
          >
            {patientBEnabled ? 'Hide Patient B' : 'Add Patient B'}
          </button>
          <button
            type="button"
            className={`pill-btn pill-btn--sm ${presenterActive ? 'pill-btn--active' : ''}`}
            onClick={() => {
              if (!presenterActive) {
                setPresenterActive(true);
                advancePresenterStep();
              } else {
                setPresenterActive(false);
              }
            }}
          >
            Presenter script
          </button>
          <button type="button" className="pill-btn pill-btn--sm" onClick={resetDemoData}>
            Reset demo data
          </button>
        </div>
      </div>

      {/* Main Neutral Phone/Browser Frame (bone background, zero gradients/cards) */}
      <div className="try-device-frame">
        <div className="try-device-header">
          <div>
            <span className="mono" style={{ fontSize: 10, letterSpacing: '0.08em' }}>
              DEMO APP FOR THE CASE STUDY
            </span>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', lineHeight: 1.05 }}>
              Clinic Consultation Finder
            </div>
          </div>
          <span className="mono" style={{ fontSize: 10 }}>
            {signedIn && !faults.notSignedIn ? 'Patient A (#7)' : 'Signed out'}
          </span>
        </div>

        <nav className="try-nav-pills" aria-label="Demo app screens">
          {SCREENS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`try-pill ${appScreen === s.id ? 'try-pill--active' : ''}`}
              onClick={() => setAppScreen(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>

        {/* SCREEN 1: SEARCH */}
        {appScreen === 'search' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input
                type="text"
                className="try-input"
                style={{ flex: 1, minWidth: 150 }}
                value={query}
                onChange={(e) => triggerDebouncedSearch({ query: e.target.value })}
                placeholder="Specialty or doctor (e.g. Dermatology)"
                aria-label="Search specialty or concern"
              />

              <select
                className="try-select"
                value={city}
                aria-label="Filter by city"
                onChange={(e) => triggerDebouncedSearch({ city: e.target.value })}
              >
                <option value="All">All cities</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
              </select>
            </div>

            <div className="try-nav-pills" role="group" aria-label="Consultation mode">
              {(['all', 'in-clinic', 'video'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`try-pill ${consultMode === m ? 'try-pill--active' : ''}`}
                  onClick={() => triggerDebouncedSearch({ consultMode: m })}
                >
                  {m}
                </button>
              ))}
            </div>

            {searchLoading && (
              <div className="mono" style={{ fontSize: 11 }}>
                Searching… (waiting for 3D response packet)
              </div>
            )}

            {searchError && (
              <div className="mono" style={{ fontSize: 11, color: '#B91C1C' }}>
                Error: {searchError}
              </div>
            )}

            {!searchLoading && !searchError && doctors.length === 0 && (
              <div className="mono" style={{ fontSize: 11 }}>
                No doctors match &ldquo;{query}&rdquo;. Try Cardiology, Dermatology, or clear
                filters.
              </div>
            )}

            <div className="try-row-list">
              {doctors.map((doc) => (
                <div key={doc.id} className="try-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{doc.name}</div>
                    <div className="mono" style={{ fontSize: 11, opacity: 0.72 }}>
                      {doc.specialization} · {doc.clinic}, {doc.city} · ★ {doc.rating} ·{' '}
                      {doc.feeInr > 0 ? `₹${doc.feeInr}` : 'Free'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="try-pill try-pill--accent"
                    onClick={() => selectDoctorAndFetchSlots(doc.id)}
                  >
                    View slots
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SCREEN 2: DOCTOR PAGE + DATE PICKER + ABORTABLE SLOTS */}
        {appScreen === 'doctor' && selectedDoctor && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{selectedDoctor.name}</div>
                <div className="mono" style={{ fontSize: 11, opacity: 0.72 }}>
                  {selectedDoctor.clinic}, {selectedDoctor.city} ·{' '}
                  {selectedDoctor.feeInr > 0 ? `Fee ₹${selectedDoctor.feeInr}` : 'Free'}
                </div>
              </div>
              {abortedChip && (
                <span
                  className="mono"
                  style={{
                    fontSize: 10,
                    padding: '3px 8px',
                    borderRadius: 999,
                    background: '#0A0A0A',
                    color: '#F5C542',
                  }}
                >
                  {abortedChip}
                </span>
              )}
            </div>

            {/* Quick doctor switch pills to test AbortController */}
            <div className="try-nav-pills">
              {liveDbSnapshot.doctors.slice(0, 3).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`try-pill ${selectedDoctorId === d.id ? 'try-pill--active' : ''}`}
                  onClick={() => selectDoctorAndFetchSlots(d.id, selectedDate)}
                >
                  {d.name.replace('Dr. ', '')}
                </button>
              ))}
            </div>

            {/* 5-day date picker */}
            <div className="try-nav-pills" role="group" aria-label="Select date">
              {dates.map((dt) => (
                <button
                  key={dt}
                  type="button"
                  className={`try-pill ${selectedDate === dt ? 'try-pill--active' : ''}`}
                  onClick={() => selectDoctorAndFetchSlots(selectedDoctorId, dt)}
                >
                  {dt.slice(5)}
                </button>
              ))}
            </div>

            {slotsLoading ? (
              <div className="mono" style={{ fontSize: 11 }}>
                Loading slots… (click another doctor or date to abort)
              </div>
            ) : slots.length === 0 ? (
              <div className="mono" style={{ fontSize: 11 }}>
                No slots published for {selectedDate}. Try 12-04 or 12-05.
              </div>
            ) : (
              <div className="try-slot-grid">
                {slots.map((sl) => (
                  <button
                    key={sl.id}
                    type="button"
                    disabled={sl.status === 'booked'}
                    className={`try-slot-chip ${
                      selectedSlotId === sl.id ? 'try-slot-chip--selected' : ''
                    }`}
                    onClick={() => selectSlotForConfirm(sl.id)}
                  >
                    {sl.slotTime} (#{sl.id}) {sl.status === 'booked' ? '· Taken' : ''}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SCREEN 3: CONFIRM + SIGN-OUT + FAKE CHECKOUT */}
        {appScreen === 'confirm' && selectedDoctor && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="try-row">
              <div>
                <div style={{ fontWeight: 600 }}>{selectedDoctor.name}</div>
                <div className="mono" style={{ fontSize: 11, opacity: 0.72 }}>
                  Slot #{selectedSlotId ?? '—'} · Date {selectedDate}
                </div>
              </div>
              <button type="button" className="try-pill" onClick={() => setSignedIn(!signedIn)}>
                {signedIn ? 'Signed in as Patient A (Sign out)' : 'Signed out (Sign in)'}
              </button>
            </div>

            {selectedDoctor.feeInr > 0 && (
              <div className="try-row">
                <div className="mono" style={{ fontSize: 11 }}>
                  Checkout fee: ₹{selectedDoctor.feeInr}
                </div>
                <button
                  type="button"
                  className={`try-pill ${faults.paymentFails ? 'try-pill--active' : ''}`}
                  onClick={() => toggleFault('paymentFails')}
                >
                  {faults.paymentFails ? 'Fail payment: ON' : 'Fail payment: OFF'}
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="try-pill try-pill--accent"
                disabled={bookingLoading || !selectedSlotId}
                onClick={() => executeBooking()}
              >
                {bookingLoading ? 'Booking… (packet in flight)' : 'Book slot'}
              </button>
              <button type="button" className="try-pill" onClick={() => setAppScreen('doctor')}>
                Change slot
              </button>
            </div>
          </div>
        )}

        {/* SCREEN 4: RESULT + MY APPOINTMENTS */}
        {appScreen === 'result' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {bookingResult ? (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: '#0A0A0A',
                  color: bookingResult.status === 201 ? '#6EE7B7' : '#FF6B4A',
                }}
              >
                <div className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                  HTTP {bookingResult.status} · {bookingResult.message}
                </div>
                {bookingResult.notificationSent && (
                  <div className="mono" style={{ fontSize: 11, color: '#EDE7DB', marginTop: 4 }}>
                    Notification sent via SMS/Email provider
                  </div>
                )}
              </div>
            ) : (
              <div className="mono" style={{ fontSize: 11 }}>
                Submit a booking on the Confirm screen to view the outcome here.
              </div>
            )}

            {bookingResult?.status === 409 && (
              <div>
                <button
                  type="button"
                  className="try-pill try-pill--accent"
                  onClick={() => selectDoctorAndFetchSlots(selectedDoctorId, selectedDate)}
                >
                  Pick another slot
                </button>
              </div>
            )}
          </div>
        )}

        {/* DATABASE TAB */}
        {appScreen === 'database' && <DatabaseViewer />}

        {/* MY APPOINTMENTS LIST (reads live from in-memory DB) */}
        {appScreen !== 'database' && (
          <div style={{ paddingTop: 10, borderTop: '1px solid rgba(10,10,10,0.14)' }}>
            <div className="mono" style={{ fontSize: 10, fontWeight: 600, marginBottom: 4 }}>
              MY APPOINTMENTS (Patient A · live DB)
            </div>
            {patientAppointments.length === 0 ? (
              <div className="mono" style={{ fontSize: 11, opacity: 0.7 }}>
                No bookings yet for Patient A.
              </div>
            ) : (
              <div className="try-row-list">
                {patientAppointments.map((appt) => (
                  <div key={appt.id} className="try-row" style={{ padding: '6px 0' }}>
                    <span className="mono" style={{ fontSize: 11 }}>
                      Appt #{appt.id} · Slot #{appt.slotId} · {appt.status}
                    </span>
                    {appt.status === 'confirmed' && (
                      <button
                        type="button"
                        className="try-pill"
                        onClick={() => cancelMyAppointment(appt.id)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {patientBEnabled && <PatientBPhone />}

      <PresenterBar />
      <TryFaultPanel />
      <NetworkStrip />
    </div>
  );
}
