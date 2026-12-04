import { create } from 'zustand';
import { DEFAULT_FAULTS, type FaultConfig, type ScenarioId, type SimEvent } from './types';
import { runScenario } from '../scenarios';
import type { NodeId, PlatformId } from '../scenes/architectureGraph';

export type InspectorTab = 'request' | 'response' | 'code' | 'data' | 'log';
export type PlaybackSpeed = 0.5 | 1 | 2;
export type CameraFocusTarget = PlatformId | 'overview';

export interface SimulationState {
  scenarioId: ScenarioId;
  faults: FaultConfig;
  events: SimEvent[];
  currentStep: number;
  packetProgress: number;
  isPlaying: boolean;
  speed: PlaybackSpeed;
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
}

function buildInitialEvents(scenarioId: ScenarioId, faults: FaultConfig): SimEvent[] {
  return runScenario(scenarioId, faults);
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  scenarioId: 'S3',
  faults: { ...DEFAULT_FAULTS },
  events: buildInitialEvents('S3', DEFAULT_FAULTS),
  currentStep: 0,
  packetProgress: 0,
  isPlaying: false,
  speed: 1,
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
      requestCount: s.requestCount + 1,
    }));
  },

  toggleFault: (key) => {
    const nextFaults = { ...get().faults, [key]: !get().faults[key] };
    const events = buildInitialEvents(get().scenarioId, nextFaults);
    set((s) => ({
      faults: nextFaults,
      events,
      currentStep: 0,
      packetProgress: 0,
      isPlaying: false,
      pulsingNodeId: null,
      requestCount: s.requestCount + 1,
    }));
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
      requestCount: s.requestCount + 1,
    }));
  },

  setSpeed: (speed) => set({ speed }),

  advanceFrame: (deltaMs, reducedMotion) => {
    const { isPlaying, events, currentStep, packetProgress, speed } = get();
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
        set({ packetProgress: 1, isPlaying: false, pulsingNodeId: currentEvent.to });
      }
      return;
    }

    const stepTransitMs = Math.max(850, Math.min(1550, currentEvent.duration * 26));
    const nextProgress = packetProgress + (deltaMs * speed) / stepTransitMs;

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
        });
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
      scenarioId,
      events,
      currentStep: clamped,
      packetProgress: autoPlay ? 0 : 1,
      isPlaying: autoPlay && events.length > 0,
      pulsingNodeId: null,
      requestCount: s.requestCount + 1,
    }));
  },
}));
