import type { InMemoryDatabase } from './database';
import type {
  CodeRef,
  DbSnapshot,
  FaultConfig,
  RequestSnapshot,
  ResponseSnapshot,
  ScenarioId,
  SimEvent,
} from './types';
import type { NodeId } from '../scenes/architectureGraph';

export interface ScenarioDefinition {
  id: ScenarioId;
  code: string;
  title: string;
  slides: string;
  summary: string;
  buildEvents: (db: InMemoryDatabase, faults: FaultConfig) => SimEvent[];
}

export interface EventStepInput {
  from: NodeId;
  to: NodeId;
  label: string;
  payload: string;
  baseDurationMs: number;
  status: SimEvent['status'];
  httpStatus?: number;
  slideRef: string;
  codeRef: CodeRef;
  requestSnapshot?: RequestSnapshot;
  responseSnapshot?: ResponseSnapshot;
  changedTable?: keyof DbSnapshot;
  changedRowIds?: number[];
  logMethod?: string;
  logPath?: string;
  laneSummary?: SimEvent['laneSummary'];
  parallelPacket?: SimEvent['parallelPacket'];
}

export class EventStreamBuilder {
  private events: SimEvent[] = [];
  private elapsedMs = 0;
  private readonly db: InMemoryDatabase;
  private readonly faults: FaultConfig;
  private readonly scenarioId: ScenarioId;

  constructor(scenarioId: ScenarioId, db: InMemoryDatabase, faults: FaultConfig) {
    this.scenarioId = scenarioId;
    this.db = db;
    this.faults = faults;
  }

  push(input: EventStepInput): SimEvent {
    const networkFactor = this.faults.slowNetwork ? 2.4 : 1;
    const duration = Math.round(input.baseDurationMs * networkFactor);
    this.elapsedMs += duration;

    const totalSec = 43451 + Math.floor(this.elapsedMs / 1000);
    const hh = String(Math.floor(totalSec / 3600) % 24).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    const ms = String(this.elapsedMs % 1000).padStart(3, '0');
    const timestamp = `${hh}:${mm}:${ss}.${ms}`;

    const stepIndex = this.events.length;
    const methodPart = input.logMethod ?? 'STEP';
    const pathPart = input.logPath ?? input.label;
    const statusPart =
      input.httpStatus !== undefined ? String(input.httpStatus) : input.status.toUpperCase();

    const event: SimEvent = {
      id: `${this.scenarioId}-${stepIndex}`,
      stepIndex,
      from: input.from,
      to: input.to,
      label: input.label,
      payload: input.payload,
      duration,
      status: input.status,
      httpStatus: input.httpStatus,
      slideRef: input.slideRef,
      codeRef: input.codeRef,
      requestSnapshot: input.requestSnapshot,
      responseSnapshot: input.responseSnapshot,
      dbSnapshot: this.db.snapshot(),
      changedTable: input.changedTable,
      changedRowIds: input.changedRowIds,
      logLine: `${timestamp} ${methodPart} ${pathPart} ${statusPart} ${duration}ms`,
      laneSummary: input.laneSummary,
      parallelPacket: input.parallelPacket,
    };

    this.events.push(event);
    return event;
  }

  build(): SimEvent[] {
    return this.events;
  }
}
