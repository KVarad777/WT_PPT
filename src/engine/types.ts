import type { NodeId } from '../scene/architectureGraph';

export type ScenarioId = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6';

export interface FaultConfig {
  cacheHit: boolean;
  notSignedIn: boolean;
  invalidSlotId: boolean;
  slotAlreadyTaken: boolean;
  paymentFails: boolean;
  slowNetwork: boolean;
  disableAbort: boolean;
  simulateServerError: boolean;
}

export const DEFAULT_FAULTS: FaultConfig = {
  cacheHit: false,
  notSignedIn: false,
  invalidSlotId: false,
  slotAlreadyTaken: false,
  paymentFails: false,
  slowNetwork: false,
  disableAbort: false,
  simulateServerError: false,
};

export interface PatientRow {
  id: number;
  name: string;
  phone: string;
}

export interface SpecializationRow {
  id: number;
  name: string;
}

export type AppMode = 'watch' | 'try';
export type TryScreen = 'search' | 'doctor' | 'confirm' | 'result' | 'database';

export interface DoctorRow {
  id: number;
  name: string;
  specializationId: number;
  clinic: string;
  city: string;
  mode: 'in-clinic' | 'video' | 'both';
  rating: number;
  experienceYears: number;
  feeInr: number;
}

export interface AvailabilityRow {
  id: number;
  doctorId: number;
  date: string;
  slotTime: string;
  status: 'free' | 'booked';
}

export interface AppointmentRow {
  id: number;
  patientId: number;
  slotId: number;
  status: 'confirmed' | 'cancelled';
}

export interface PaymentRow {
  id: number;
  appointmentId: number;
  amountInr: number;
  status: 'captured' | 'failed' | 'rolled_back';
}

export interface ReviewRow {
  id: number;
  doctorId: number;
  patientId: number;
  rating: number;
}

export interface DbSnapshot {
  patients: PatientRow[];
  specializations: SpecializationRow[];
  doctors: DoctorRow[];
  availability: AvailabilityRow[];
  appointments: AppointmentRow[];
  payments: PaymentRow[];
  reviews: ReviewRow[];
}

export interface CodeRef {
  title: string;
  snippet: string;
  activeLine: number;
}

export interface RequestSnapshot {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: unknown;
}

export interface ResponseSnapshot {
  status: number;
  latencyMs: number;
  body: unknown;
}

export interface SimEvent {
  id: string;
  stepIndex: number;
  from: NodeId;
  to: NodeId;
  label: string;
  payload: string;
  duration: number;
  status: 'flight' | 'ok' | 'err' | 'aborted';
  httpStatus?: number;
  slideRef: string;
  codeRef: CodeRef;
  requestSnapshot?: RequestSnapshot;
  responseSnapshot?: ResponseSnapshot;
  dbSnapshot: DbSnapshot;
  changedTable?: keyof DbSnapshot;
  changedRowIds?: number[];
  logLine: string;
  laneSummary?: {
    laneA: { label: string; status: 'flight' | 'ok' | 'err'; detail: string };
    laneB: { label: string; status: 'flight' | 'ok' | 'err'; detail: string };
  };
  parallelPacket?: {
    from: NodeId;
    to: NodeId;
    label: string;
    status: 'flight' | 'ok' | 'err';
  };
}
