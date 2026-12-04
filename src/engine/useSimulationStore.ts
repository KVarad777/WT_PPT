import { create } from 'zustand';
import { InMemoryDatabase, getDemoDates } from './database';
import {
  DEFAULT_FAULTS,
  type AppMode,
  type AvailabilityRow,
  type DbSnapshot,
  type DoctorRow,
  type FaultConfig,
  type ScenarioId,
  type SimEvent,
  type TryScreen,
} from './types';
import { runScenario } from '../scenarios';
import { runTryBooking, runTryDoubleBooking, runTrySearch, runTrySlots } from './tryItRunner';
import type { NodeId, PlatformId } from '../scene/architectureGraph';

export type InspectorTab = 'request' | 'response' | 'code' | 'data' | 'log';
export type PlaybackSpeed = 0.5 | 1 | 2;
export type TrySpeed = 'realtime' | 'slowmo';
export type CameraFocusTarget = PlatformId | 'overview';

export interface NetworkEntry {
  id: string;
  method: 'GET' | 'POST';
  path: string;
  status: number | 'ABORTED';
  latencyMs: number;
  events: SimEvent[];
}

export interface BookingOutcome {
  status: number;
  appointmentId?: number;
  message: string;
  notificationSent?: boolean;
}

type PendingResolver = () => void;

const sharedLiveDb = new InMemoryDatabase();
let activeSlotTicket = 0;

export interface SimulationState {
  // Watch / Shared Engine State
  mode: AppMode;
  scenarioId: ScenarioId;
  faults: FaultConfig;
  events: SimEvent[];
  currentStep: number;
  packetProgress: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  trySpeed: TrySpeed;
  requestCount: number;
  pulsingNodeId: NodeId | null;
  inspectorTab: InspectorTab;
  inspectorOpen: boolean;
  selectedNodeId: NodeId | null;
  hoveredNodeId: NodeId | null;
  hoveredEntityLabel: string | null;
  followPacket: boolean;
  freeExplore: boolean;
  activeDistrict: CameraFocusTarget;
  activeTableFocus: string | null;
  domainStepIndex: number;

  // Try-It App State (reads/writes liveDb through MockExpressRouter)
  liveDbSnapshot: DbSnapshot;
  appScreen: TryScreen;
  query: string;
  city: string;
  consultMode: 'all' | 'in-clinic' | 'video';
  searchLoading: boolean;
  searchError: string | null;
  doctors: Array<DoctorRow & { specialization: string }>;
  selectedDoctorId: number;
  selectedDate: string;
  slotsLoading: boolean;
  abortedChip: string | null;
  lastSlotPath: string | null;
  slots: AvailabilityRow[];
  selectedSlotId: number | null;
  signedIn: boolean;
  bookingLoading: boolean;
  bookingResult: BookingOutcome | null;

  // Patient B (Double-booking demo)
  patientBEnabled: boolean;
  patientBSlotId: number | null;
  patientBResult: BookingOutcome | null;

  // Network strip & Presenter script
  networkHistory: NetworkEntry[];
  presenterActive: boolean;
  presenterStep: number;
  pendingTryCallback: PendingResolver | null;

  // Actions
  setMode: (mode: AppMode, targetScreen?: TryScreen) => void;
  setAppScreen: (screen: TryScreen) => void;
  setDomainStepIndex: (idx: number) => void;
  selectScenario: (scenarioId: ScenarioId, autoPlay?: boolean) => void;
  toggleFault: (key: keyof FaultConfig) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  seekStep: (stepIndex: number) => void;
  restart: (autoPlay?: boolean) => void;
  setSpeed: (speed: PlaybackSpeed) => void;
  setTrySpeed: (trySpeed: TrySpeed) => void;
  advanceFrame: (deltaMs: number, reducedMotion: boolean) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  setInspectorOpen: (open: boolean) => void;
  selectNode: (nodeId: NodeId | null) => void;
  setHoverEntity: (nodeId: NodeId | null, label: string | null) => void;
  setFollowPacket: (follow: boolean) => void;
  setFreeExplore: (free: boolean) => void;
  setActiveDistrict: (district: CameraFocusTarget) => void;
  setActiveTableFocus: (tableName: string | null) => void;
  jumpToScenarioStep: (scenarioId: ScenarioId, stepIndex?: number, autoPlay?: boolean) => void;

  // Try-It Actions (all drive MockExpressRouter + InMemoryDatabase + 3D packet stream)
  setSearchFilters: (patch: {
    query?: string;
    city?: string;
    consultMode?: 'all' | 'in-clinic' | 'video';
  }) => void;
  executeSearch: (immediate?: boolean) => void;
  selectDoctorAndFetchSlots: (doctorId: number, date?: string, immediate?: boolean) => void;
  selectSlotForConfirm: (slotId: number) => void;
  setSignedIn: (signedIn: boolean) => void;
  executeBooking: (immediate?: boolean) => void;
  togglePatientB: (enabled?: boolean) => void;
  setPatientBSlotId: (slotId: number | null) => void;
  executeBookBothAtOnce: (immediate?: boolean) => void;
  cancelMyAppointment: (appointmentId: number) => void;
  inspectNetworkEntry: (entryId: string) => void;
  resetDemoData: () => void;
  setPresenterActive: (active: boolean) => void;
  advancePresenterStep: () => void;
}

function buildInitialEvents(scenarioId: ScenarioId, faults: FaultConfig): SimEvent[] {
  return runScenario(scenarioId, faults);
}

function mapErrorMessage(status: number, body: unknown): string {
  const errObj = (body ?? {}) as { error?: string; message?: string };
  if (status === 409) return 'That slot was just taken. Pick another';
  if (status === 401) return 'Please sign in as Patient A to book a slot.';
  if (status === 400) return errObj.message ?? 'Invalid slot selection.';
  if (status === 402) return 'Payment declined — slot claim rolled back cleanly.';
  if (status >= 500) return 'Server error (500). Please retry in a moment.';
  return errObj.message ?? 'Request failed.';
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  mode: 'watch',
  scenarioId: 'S3',
  faults: { ...DEFAULT_FAULTS },
  events: buildInitialEvents('S3', DEFAULT_FAULTS),
  currentStep: 0,
  packetProgress: 0,
  isPlaying: false,
  speed: 1,
  trySpeed: 'realtime',
  requestCount: 1,
  pulsingNodeId: null,
  inspectorTab: 'code',
  inspectorOpen: false,
  selectedNodeId: null,
  hoveredNodeId: null,
  hoveredEntityLabel: null,
  followPacket: false,
  freeExplore: false,
  activeDistrict: 'overview',
  activeTableFocus: null,
  domainStepIndex: 0,

  liveDbSnapshot: sharedLiveDb.snapshot(),
  appScreen: 'search',
  query: '',
  city: 'All',
  consultMode: 'all',
  searchLoading: false,
  searchError: null,
  doctors: sharedLiveDb.searchDoctors(''),
  selectedDoctorId: 101,
  selectedDate: getDemoDates()[0],
  slotsLoading: false,
  abortedChip: null,
  lastSlotPath: null,
  slots: sharedLiveDb.getSlotsByDoctor(101, getDemoDates()[0]),
  selectedSlotId: 42,
  signedIn: true,
  bookingLoading: false,
  bookingResult: null,
  patientBEnabled: false,
  patientBSlotId: 42,
  patientBResult: null,
  networkHistory: [],
  presenterActive: false,
  presenterStep: 0,
  pendingTryCallback: null,

  setMode: (mode, targetScreen) =>
    set((s) => ({
      mode,
      appScreen: targetScreen ?? s.appScreen,
      activeDistrict: mode === 'try' ? 'overview' : s.activeDistrict,
    })),

  setAppScreen: (appScreen) => set({ appScreen }),
  setDomainStepIndex: (domainStepIndex) => set({ domainStepIndex }),

  selectScenario: (scenarioId, autoPlay = true) => {
    const faults = get().faults;
    const events = buildInitialEvents(scenarioId, faults);
    set((s) => ({
      scenarioId,
      events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: autoPlay && events.length > 0,
      pulsingNodeId: null,
      pendingTryCallback: null,
      requestCount: s.requestCount + 1,
    }));
  },

  toggleFault: (key) => {
    const nextFaults = { ...get().faults, [key]: !get().faults[key] };
    const faultNodeMap: Partial<Record<keyof FaultConfig, NodeId>> = {
      cacheHit: 'edge-cache',
      notSignedIn: 'edge-gateway',
      invalidSlotId: 'api-express',
      slotAlreadyTaken: 'db-primary',
      paymentFails: 'mod-payment',
      slowNetwork: 'edge-lb',
      disableAbort: 'client-desktop',
      simulateServerError: 'plat-monitoring',
    };
    if (get().mode === 'watch') {
      const events = buildInitialEvents(get().scenarioId, nextFaults);
      set((s) => ({
        faults: nextFaults,
        events,
        currentStep: 0,
        packetProgress: 0,
        isPlaying: false,
        pulsingNodeId: null,
        selectedNodeId: faultNodeMap[key] ?? s.selectedNodeId,
        requestCount: s.requestCount + 1,
      }));
    } else {
      set({
        faults: nextFaults,
        selectedNodeId: faultNodeMap[key] ?? null,
      });
    }
  },

  play: () => {
    const { events, currentStep, packetProgress } = get();
    if (events.length === 0) return;
    if (currentStep >= events.length - 1 && packetProgress >= 1) {
      set((s) => ({
        currentStep: 0,
        packetProgress: 0,
        isPlaying: true,
        requestCount: s.requestCount + 1,
      }));
      return;
    }
    set({ isPlaying: true });
  },

  pause: () => set({ isPlaying: false }),

  togglePlay: () => {
    if (get().isPlaying) {
      get().pause();
    } else {
      get().play();
    }
  },

  stepForward: () => {
    const { events, currentStep } = get();
    if (events.length === 0) return;
    const next = Math.min(events.length - 1, currentStep + 1);
    const ev = events[next];
    set({
      isPlaying: false,
      currentStep: next,
      packetProgress: 1,
      pulsingNodeId: ev?.to ?? null,
    });
  },

  stepBackward: () => {
    const { events, currentStep } = get();
    if (events.length === 0) return;
    const prev = Math.max(0, currentStep - 1);
    const ev = events[prev];
    set({
      isPlaying: false,
      currentStep: prev,
      packetProgress: 1,
      pulsingNodeId: ev?.to ?? null,
    });
  },

  seekStep: (stepIndex) => {
    const { events } = get();
    if (events.length === 0) return;
    const clamped = Math.max(0, Math.min(events.length - 1, stepIndex));
    const ev = events[clamped];
    set({
      isPlaying: false,
      currentStep: clamped,
      packetProgress: 1,
      pulsingNodeId: ev?.to ?? null,
    });
  },

  restart: (autoPlay = true) => {
    const events = buildInitialEvents(get().scenarioId, get().faults);
    set((s) => ({
      events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: autoPlay && events.length > 0,
      pulsingNodeId: null,
      pendingTryCallback: null,
      requestCount: s.requestCount + 1,
    }));
  },

  setSpeed: (speed) => set({ speed }),
  setTrySpeed: (trySpeed) => set({ trySpeed }),

  advanceFrame: (deltaMs, reducedMotion) => {
    const {
      isPlaying,
      events,
      currentStep,
      packetProgress,
      speed,
      mode,
      trySpeed,
      pendingTryCallback,
    } = get();
    if (!isPlaying || events.length === 0) return;

    const currentEvent = events[currentStep];
    if (!currentEvent) {
      set({ isPlaying: false });
      return;
    }

    if (reducedMotion) {
      if (currentStep < events.length - 1) {
        set({
          currentStep: currentStep + 1,
          packetProgress: 1,
          pulsingNodeId: events[currentStep + 1].to,
        });
      } else {
        set({
          packetProgress: 1,
          isPlaying: false,
          pulsingNodeId: currentEvent.to,
          pendingTryCallback: null,
        });
        pendingTryCallback?.();
      }
      return;
    }

    const baseHopMs =
      mode === 'try'
        ? trySpeed === 'realtime'
          ? 145
          : 780
        : Math.max(850, Math.min(1550, currentEvent.duration * 26));

    const effectiveSpeed = mode === 'try' ? 1 : speed;
    const nextProgress = packetProgress + (deltaMs * effectiveSpeed) / baseHopMs;

    if (nextProgress >= 1) {
      if (currentStep < events.length - 1) {
        set({
          currentStep: currentStep + 1,
          packetProgress: 0,
          pulsingNodeId: currentEvent.to,
        });
      } else {
        set({
          packetProgress: 1,
          isPlaying: false,
          pulsingNodeId: currentEvent.to,
          pendingTryCallback: null,
        });
        pendingTryCallback?.();
      }
    } else {
      set({ packetProgress: nextProgress });
    }
  },

  setInspectorTab: (inspectorTab) => set({ inspectorTab, inspectorOpen: true }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  selectNode: (selectedNodeId) => set({ selectedNodeId, inspectorOpen: Boolean(selectedNodeId) }),
  setHoverEntity: (hoveredNodeId, hoveredEntityLabel) => set({ hoveredNodeId, hoveredEntityLabel }),
  setFollowPacket: (followPacket) => set({ followPacket }),
  setFreeExplore: (freeExplore) => set({ freeExplore }),
  setActiveDistrict: (activeDistrict) => set({ activeDistrict }),
  setActiveTableFocus: (activeTableFocus) => set({ activeTableFocus }),

  jumpToScenarioStep: (scenarioId, stepIndex = 0, autoPlay = true) => {
    const events = buildInitialEvents(scenarioId, get().faults);
    const clamped = Math.max(0, Math.min(Math.max(0, events.length - 1), stepIndex));
    set((s) => ({
      mode: 'watch',
      scenarioId,
      events,
      currentStep: clamped,
      packetProgress: autoPlay ? 0 : 1,
      isPlaying: autoPlay && events.length > 0,
      pulsingNodeId: null,
      requestCount: s.requestCount + 1,
    }));
  },

  setSearchFilters: (patch) =>
    set((s) => ({
      query: patch.query ?? s.query,
      city: patch.city ?? s.city,
      consultMode: patch.consultMode ?? s.consultMode,
    })),

  executeSearch: (immediate = false) => {
    const { query, city, consultMode, faults } = get();
    const res = runTrySearch(sharedLiveDb, faults, {
      query,
      city,
      mode: consultMode,
    });

    const applyResult = () => {
      const ok = res.response.status === 200;
      const body = res.response.body as {
        doctors?: Array<DoctorRow & { specialization: string }>;
        message?: string;
      };
      const entry: NetworkEntry = {
        id: `net-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        method: res.method,
        path: res.path,
        status: res.response.status,
        latencyMs: res.totalLatencyMs,
        events: res.events,
      };
      set((s) => ({
        searchLoading: false,
        searchError: ok ? null : mapErrorMessage(res.response.status, res.response.body),
        doctors: ok ? (body.doctors ?? []) : s.doctors,
        liveDbSnapshot: sharedLiveDb.snapshot(),
        networkHistory: [entry, ...s.networkHistory].slice(0, 12),
      }));
    };

    if (immediate) {
      set((s) => ({
        events: res.events,
        currentStep: Math.max(0, res.events.length - 1),
        packetProgress: 1,
        isPlaying: false,
        requestCount: s.requestCount + 1,
      }));
      applyResult();
      return;
    }

    set((s) => ({
      searchLoading: true,
      searchError: null,
      events: res.events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: true,
      pendingTryCallback: applyResult,
      requestCount: s.requestCount + 1,
    }));
  },

  selectDoctorAndFetchSlots: (doctorId, date, immediate = false) => {
    const targetDate = date ?? get().selectedDate;
    const prevLoading = get().slotsLoading;
    const prevPath = get().lastSlotPath;
    const abortedPrevPath = prevLoading && prevPath ? prevPath : undefined;

    activeSlotTicket += 1;
    const myTicket = activeSlotTicket;

    const res = runTrySlots(sharedLiveDb, get().faults, {
      doctorId,
      date: targetDate,
      abortedPrevPath,
    });

    const applyResult = () => {
      if (myTicket !== activeSlotTicket) return;
      const ok = res.response.status === 200;
      const body = res.response.body as { slots?: AvailabilityRow[] };
      const freshSlots = ok ? (body.slots ?? []) : [];
      const firstFree = freshSlots.find((sl) => sl.status === 'free')?.id ?? null;

      const newHistory: NetworkEntry[] = [];
      if (abortedPrevPath) {
        newHistory.push({
          id: `net-ab-${Date.now()}`,
          method: 'GET',
          path: abortedPrevPath,
          status: 'ABORTED',
          latencyMs: 7,
          events: res.events.slice(0, 1),
        });
      }
      newHistory.push({
        id: `net-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        method: res.method,
        path: res.path,
        status: res.response.status,
        latencyMs: res.totalLatencyMs,
        events: res.events,
      });

      set((s) => ({
        slotsLoading: false,
        slots: freshSlots,
        selectedSlotId: firstFree,
        patientBSlotId: firstFree,
        liveDbSnapshot: sharedLiveDb.snapshot(),
        networkHistory: [...newHistory.reverse(), ...s.networkHistory].slice(0, 12),
      }));
    };

    if (immediate) {
      set((s) => ({
        appScreen: 'doctor',
        selectedDoctorId: doctorId,
        selectedDate: targetDate,
        abortedChip: abortedPrevPath ? `Aborted ${abortedPrevPath}` : null,
        lastSlotPath: res.path,
        events: res.events,
        currentStep: Math.max(0, res.events.length - 1),
        packetProgress: 1,
        isPlaying: false,
        requestCount: s.requestCount + 1,
      }));
      applyResult();
      return;
    }

    set((s) => ({
      appScreen: 'doctor',
      selectedDoctorId: doctorId,
      selectedDate: targetDate,
      slotsLoading: true,
      abortedChip: abortedPrevPath ? `Request aborted (${abortedPrevPath})` : null,
      lastSlotPath: res.path,
      events: res.events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: true,
      pendingTryCallback: applyResult,
      requestCount: s.requestCount + 1,
    }));
  },

  selectSlotForConfirm: (slotId) =>
    set({
      selectedSlotId: slotId,
      appScreen: 'confirm',
      bookingResult: null,
    }),

  setSignedIn: (signedIn) => set({ signedIn }),

  executeBooking: (immediate = false) => {
    const { selectedSlotId, selectedDoctorId, signedIn, faults, selectedDate } = get();
    if (!selectedSlotId) return;

    const doc = sharedLiveDb.findDoctorById(selectedDoctorId);
    const amountInr = doc?.feeInr ?? 0;

    const res = runTryBooking(sharedLiveDb, faults, {
      patientId: 7,
      clientNode: 'client-desktop',
      slotId: selectedSlotId,
      signedIn,
      requirePayment: amountInr > 0,
      amountInr,
    });

    const applyResult = () => {
      const ok = res.response.status === 201;
      const body = res.response.body as { appointmentId?: number };
      const refreshedSlots = sharedLiveDb.getSlotsByDoctor(selectedDoctorId, selectedDate);

      const entry: NetworkEntry = {
        id: `net-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        method: res.method,
        path: res.path,
        status: res.response.status,
        latencyMs: res.totalLatencyMs,
        events: res.events,
      };

      set((s) => ({
        bookingLoading: false,
        appScreen: 'result',
        slots: refreshedSlots,
        liveDbSnapshot: sharedLiveDb.snapshot(),
        bookingResult: {
          status: res.response.status,
          appointmentId: ok ? body.appointmentId : undefined,
          message: ok
            ? `Confirmed! Appointment #${body.appointmentId}`
            : mapErrorMessage(res.response.status, res.response.body),
          notificationSent: ok,
        },
        networkHistory: [entry, ...s.networkHistory].slice(0, 12),
      }));
    };

    if (immediate) {
      set((s) => ({
        events: res.events,
        currentStep: Math.max(0, res.events.length - 1),
        packetProgress: 1,
        isPlaying: false,
        requestCount: s.requestCount + 1,
      }));
      applyResult();
      return;
    }

    set((s) => ({
      bookingLoading: true,
      bookingResult: null,
      events: res.events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: true,
      pendingTryCallback: applyResult,
      requestCount: s.requestCount + 1,
    }));
  },

  togglePatientB: (enabled) =>
    set((s) => ({
      patientBEnabled: enabled ?? !s.patientBEnabled,
      patientBResult: null,
    })),

  setPatientBSlotId: (patientBSlotId) => set({ patientBSlotId }),

  executeBookBothAtOnce: (immediate = false) => {
    const { selectedSlotId, patientBSlotId, selectedDoctorId, selectedDate, faults } = get();
    const targetSlotId = selectedSlotId ?? patientBSlotId ?? 42;
    const doc = sharedLiveDb.findDoctorById(selectedDoctorId);
    const amountInr = doc?.feeInr ?? 0;

    const race = runTryDoubleBooking(sharedLiveDb, faults, {
      slotId: targetSlotId,
      patientAId: 7,
      patientBId: 12,
      requirePayment: amountInr > 0,
      amountInr,
    });

    const applyResult = () => {
      const aOk = race.resA.status === 201;
      const bOk = race.resB.status === 201;
      const aBody = race.resA.body as { appointmentId?: number };
      const bBody = race.resB.body as { appointmentId?: number };
      const refreshedSlots = sharedLiveDb.getSlotsByDoctor(selectedDoctorId, selectedDate);

      const entryA: NetworkEntry = {
        id: `net-a-${Date.now()}`,
        method: 'POST',
        path: '/api/appointments (Patient A)',
        status: race.resA.status,
        latencyMs: race.totalLatencyMs,
        events: race.events,
      };
      const entryB: NetworkEntry = {
        id: `net-b-${Date.now() + 1}`,
        method: 'POST',
        path: '/api/appointments (Patient B)',
        status: race.resB.status,
        latencyMs: race.totalLatencyMs + 3,
        events: race.events,
      };

      set((s) => ({
        bookingLoading: false,
        appScreen: 'result',
        slots: refreshedSlots,
        liveDbSnapshot: sharedLiveDb.snapshot(),
        bookingResult: {
          status: race.resA.status,
          appointmentId: aOk ? aBody.appointmentId : undefined,
          message: aOk
            ? `Patient A booked #${aBody.appointmentId}`
            : mapErrorMessage(race.resA.status, race.resA.body),
          notificationSent: aOk,
        },
        patientBResult: {
          status: race.resB.status,
          appointmentId: bOk ? bBody.appointmentId : undefined,
          message: bOk
            ? `Patient B booked #${bBody.appointmentId}`
            : mapErrorMessage(race.resB.status, race.resB.body),
          notificationSent: bOk,
        },
        networkHistory: [entryB, entryA, ...s.networkHistory].slice(0, 12),
      }));
    };

    if (immediate) {
      set((s) => ({
        events: race.events,
        currentStep: Math.max(0, race.events.length - 1),
        packetProgress: 1,
        isPlaying: false,
        requestCount: s.requestCount + 2,
      }));
      applyResult();
      return;
    }

    set((s) => ({
      patientBEnabled: true,
      bookingLoading: true,
      bookingResult: null,
      patientBResult: null,
      events: race.events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: true,
      pendingTryCallback: applyResult,
      requestCount: s.requestCount + 2,
    }));
  },

  cancelMyAppointment: (appointmentId) => {
    sharedLiveDb.cancelAppointment(appointmentId);
    const { selectedDoctorId, selectedDate } = get();
    set({
      liveDbSnapshot: sharedLiveDb.snapshot(),
      slots: sharedLiveDb.getSlotsByDoctor(selectedDoctorId, selectedDate),
    });
  },

  inspectNetworkEntry: (entryId) => {
    const found = get().networkHistory.find((e) => e.id === entryId);
    if (!found || found.events.length === 0) return;
    set({
      events: found.events,
      currentStep: found.events.length - 1,
      packetProgress: 1,
      isPlaying: false,
      inspectorOpen: true,
      inspectorTab: 'request',
    });
  },

  resetDemoData: () => {
    sharedLiveDb.reset();
    const firstDate = getDemoDates()[0];
    set({
      faults: { ...DEFAULT_FAULTS },
      liveDbSnapshot: sharedLiveDb.snapshot(),
      appScreen: 'search',
      query: '',
      city: 'All',
      consultMode: 'all',
      doctors: sharedLiveDb.searchDoctors(''),
      selectedDoctorId: 101,
      selectedDate: firstDate,
      slots: sharedLiveDb.getSlotsByDoctor(101, firstDate),
      selectedSlotId: 42,
      signedIn: true,
      bookingLoading: false,
      bookingResult: null,
      patientBEnabled: false,
      patientBSlotId: 42,
      patientBResult: null,
      abortedChip: null,
      networkHistory: [],
      presenterActive: false,
      presenterStep: 0,
      isPlaying: false,
      pendingTryCallback: null,
    });
  },

  setPresenterActive: (presenterActive) =>
    set({
      presenterActive,
      presenterStep: 0,
      mode: presenterActive ? 'try' : get().mode,
    }),

  advancePresenterStep: () => {
    const step = get().presenterStep;
    const state = get();
    if (step === 0) {
      state.resetDemoData();
      set({ mode: 'try', presenterActive: true, presenterStep: 1, appScreen: 'search' });
      state.setSearchFilters({ query: 'Dermatology' });
      state.executeSearch();
    } else if (step === 1) {
      set({ presenterStep: 2 });
      state.selectDoctorAndFetchSlots(103, getDemoDates()[0]);
    } else if (step === 2) {
      set({ presenterStep: 3 });
      state.selectSlotForConfirm(46);
    } else if (step === 3) {
      set({ presenterStep: 4 });
      state.executeBooking();
    } else if (step === 4) {
      set({
        presenterStep: 5,
        patientBEnabled: true,
        selectedDoctorId: 101,
        selectedSlotId: 42,
        patientBSlotId: 42,
      });
      state.executeBookBothAtOnce();
    } else if (step === 5) {
      set({ presenterStep: 6, signedIn: false, appScreen: 'confirm', selectedSlotId: 43 });
      state.executeBooking();
    } else if (step === 6) {
      set({
        presenterStep: 7,
        appScreen: 'database',
        signedIn: true,
        inspectorOpen: true,
        inspectorTab: 'data',
      });
    } else {
      state.resetDemoData();
      set({ presenterActive: false, presenterStep: 0 });
    }
  },
}));
