import type {
  AppointmentRow,
  AvailabilityRow,
  DbSnapshot,
  DoctorRow,
  PatientRow,
  PaymentRow,
  ReviewRow,
  SpecializationRow,
} from './types';

function createInitialData(): DbSnapshot {
  const patients: PatientRow[] = [
    { id: 7, name: 'Ananya Rao', phone: '+91-98xxx-1042' },
    { id: 12, name: 'Rohan Mehta', phone: '+91-98xxx-2088' },
  ];

  const specializations: SpecializationRow[] = [
    { id: 1, name: 'Cardiology' },
    { id: 2, name: 'Dermatology' },
    { id: 3, name: 'Pediatrics' },
  ];

  const doctors: DoctorRow[] = [
    {
      id: 101,
      name: 'Dr. Priya Sharma',
      specializationId: 1,
      clinic: 'Indiranagar Heart Clinic',
      feeInr: 800,
    },
    {
      id: 102,
      name: 'Dr. Vikram Nair',
      specializationId: 1,
      clinic: 'Koramangala Care',
      feeInr: 650,
    },
    {
      id: 103,
      name: 'Dr. Meera Iyer',
      specializationId: 2,
      clinic: 'Jayanagar Skin Studio',
      feeInr: 600,
    },
  ];

  const availability: AvailabilityRow[] = [
    { id: 41, doctorId: 101, slotTime: '10:00 IST', status: 'free' },
    { id: 42, doctorId: 101, slotTime: '10:30 IST', status: 'free' },
    { id: 43, doctorId: 101, slotTime: '11:00 IST', status: 'free' },
    { id: 44, doctorId: 102, slotTime: '10:00 IST', status: 'free' },
  ];

  const appointments: AppointmentRow[] = [
    { id: 901, patientId: 12, slotId: 39, status: 'confirmed' },
  ];

  const payments: PaymentRow[] = [
    { id: 501, appointmentId: 901, amountInr: 650, status: 'captured' },
  ];

  const reviews: ReviewRow[] = [
    { id: 301, doctorId: 101, patientId: 12, rating: 5 },
    { id: 302, doctorId: 102, patientId: 7, rating: 4 },
  ];

  return {
    patients,
    specializations,
    doctors,
    availability,
    appointments,
    payments,
    reviews,
  };
}

export function cloneSnapshot(data: DbSnapshot): DbSnapshot {
  return {
    patients: data.patients.map((r) => ({ ...r })),
    specializations: data.specializations.map((r) => ({ ...r })),
    doctors: data.doctors.map((r) => ({ ...r })),
    availability: data.availability.map((r) => ({ ...r })),
    appointments: data.appointments.map((r) => ({ ...r })),
    payments: data.payments.map((r) => ({ ...r })),
    reviews: data.reviews.map((r) => ({ ...r })),
  };
}

export interface TransactionHandle {
  claimFreeSlot: (slotId: number) => { rowCount: number; slot?: AvailabilityRow };
  insertAppointment: (patientId: number, slotId: number) => AppointmentRow;
  insertPayment: (
    appointmentId: number,
    amountInr: number,
    status: PaymentRow['status'],
  ) => PaymentRow;
  commit: () => void;
  rollback: () => void;
  isCommitted: () => boolean;
  isRolledBack: () => boolean;
}

export class InMemoryDatabase {
  private data: DbSnapshot;

  constructor(seed?: DbSnapshot) {
    this.data = seed ? cloneSnapshot(seed) : createInitialData();
  }

  snapshot(): DbSnapshot {
    return cloneSnapshot(this.data);
  }

  reset(): void {
    this.data = createInitialData();
  }

  searchDoctors(query: string): Array<DoctorRow & { specialization: string }> {
    const normalized = query.trim().toLowerCase();
    return this.data.doctors
      .map((doc) => {
        const spec =
          this.data.specializations.find((s) => s.id === doc.specializationId)?.name ?? 'General';
        return { ...doc, specialization: spec };
      })
      .filter(
        (d) =>
          normalized.length === 0 ||
          d.name.toLowerCase().includes(normalized) ||
          d.specialization.toLowerCase().includes(normalized) ||
          d.clinic.toLowerCase().includes(normalized),
      );
  }

  getSlotsByDoctor(doctorId: number): AvailabilityRow[] {
    return this.data.availability.filter((s) => s.doctorId === doctorId).map((s) => ({ ...s }));
  }

  findSlotById(slotId: number): AvailabilityRow | undefined {
    const found = this.data.availability.find((s) => s.id === slotId);
    return found ? { ...found } : undefined;
  }

  setSlotStatus(slotId: number, status: AvailabilityRow['status']): void {
    const slot = this.data.availability.find((s) => s.id === slotId);
    if (slot) {
      slot.status = status;
    }
  }

  beginTransaction(): TransactionHandle {
    const staging = cloneSnapshot(this.data);
    let committed = false;
    let rolledBack = false;

    const assertActive = () => {
      if (committed || rolledBack) {
        throw new Error('Transaction already finalized');
      }
    };

    return {
      claimFreeSlot: (slotId: number) => {
        assertActive();
        // Mirrors: UPDATE Availability SET status='booked' WHERE id=$1 AND status='free'
        const slot = staging.availability.find((s) => s.id === slotId && s.status === 'free');
        if (!slot) {
          return { rowCount: 0 };
        }
        slot.status = 'booked';
        return { rowCount: 1, slot: { ...slot } };
      },

      insertAppointment: (patientId: number, slotId: number) => {
        assertActive();
        const nextId = staging.appointments.reduce((max, a) => Math.max(max, a.id), 900) + 1;
        const row: AppointmentRow = {
          id: nextId,
          patientId,
          slotId,
          status: 'confirmed',
        };
        staging.appointments.push(row);
        return { ...row };
      },

      insertPayment: (appointmentId: number, amountInr: number, status: PaymentRow['status']) => {
        assertActive();
        const nextId = staging.payments.reduce((max, p) => Math.max(max, p.id), 500) + 1;
        const row: PaymentRow = {
          id: nextId,
          appointmentId,
          amountInr,
          status,
        };
        staging.payments.push(row);
        return { ...row };
      },

      commit: () => {
        assertActive();
        this.data = staging;
        committed = true;
      },

      rollback: () => {
        assertActive();
        rolledBack = true;
      },

      isCommitted: () => committed,
      isRolledBack: () => rolledBack,
    };
  }
}
