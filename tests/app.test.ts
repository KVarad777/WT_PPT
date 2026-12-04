import { beforeEach, describe, expect, it } from 'vitest';
import { useSimulationStore } from '../src/engine/useSimulationStore';

describe('Try-It mock app & engine integration', () => {
  beforeEach(() => {
    useSimulationStore.getState().resetDemoData();
  });

  it('gives 201 to Patient A and 409 to Patient B on simultaneous concurrent booking', () => {
    const store = useSimulationStore.getState();
    store.selectDoctorAndFetchSlots(101, '2026-12-04', true);
    store.selectSlotForConfirm(42);
    useSimulationStore.getState().setPatientBSlotId(42);

    useSimulationStore.getState().executeBookBothAtOnce(true);

    const next = useSimulationStore.getState();
    expect(next.bookingResult?.status).toBe(201);
    expect(next.patientBResult?.status).toBe(409);
    expect(next.patientBResult?.message).toMatch(/taken/i);
    expect(next.liveDbSnapshot.availability.find((s) => s.id === 42)?.status).toBe('booked');
  });

  it('aborts stale in-flight slot request when switching doctors quickly', () => {
    const store = useSimulationStore.getState();
    // Start non-immediate fetch for Doctor 101 (stays slotsLoading=true)
    store.selectDoctorAndFetchSlots(101, '2026-12-04', false);
    expect(useSimulationStore.getState().slotsLoading).toBe(true);

    // Rapidly switch to Doctor 103 before 101 packet finishes
    useSimulationStore.getState().selectDoctorAndFetchSlots(103, '2026-12-04', true);

    const next = useSimulationStore.getState();
    expect(next.abortedChip).toMatch(/Aborted/i);
    expect(next.networkHistory.some((n) => n.status === 'ABORTED')).toBe(true);
    expect(next.slots.every((s) => s.doctorId === 103)).toBe(true);
  });

  it('returns 401 and leaves slot free when Patient A is signed out', () => {
    const store = useSimulationStore.getState();
    store.selectDoctorAndFetchSlots(101, '2026-12-04', true);
    store.selectSlotForConfirm(42);
    useSimulationStore.getState().setSignedIn(false);

    useSimulationStore.getState().executeBooking(true);

    const next = useSimulationStore.getState();
    expect(next.bookingResult?.status).toBe(401);
    expect(next.bookingResult?.message).toMatch(/sign in/i);
    expect(next.liveDbSnapshot.availability.find((s) => s.id === 42)?.status).toBe('free');
  });

  it('keeps app UI state in sync with engine responses through search, book, and cancel', () => {
    const store = useSimulationStore.getState();
    store.setSearchFilters({ query: 'Dermatology' });
    useSimulationStore.getState().executeSearch(true);

    let state = useSimulationStore.getState();
    expect(state.doctors.length).toBeGreaterThan(0);
    expect(state.doctors.every((d) => d.specialization === 'Dermatology')).toBe(true);

    state.selectDoctorAndFetchSlots(103, '2026-12-04', true);
    useSimulationStore.getState().selectSlotForConfirm(46);
    useSimulationStore.getState().executeBooking(true);

    state = useSimulationStore.getState();
    expect(state.appScreen).toBe('result');
    expect(state.bookingResult?.status).toBe(201);
    const apptId = state.bookingResult?.appointmentId;
    expect(apptId).toBeDefined();
    expect(state.liveDbSnapshot.availability.find((s) => s.id === 46)?.status).toBe('booked');

    // Cancelling releases slot #46 back to free
    state.cancelMyAppointment(apptId!);
    state = useSimulationStore.getState();
    expect(state.liveDbSnapshot.availability.find((s) => s.id === 46)?.status).toBe('free');
  });
});
