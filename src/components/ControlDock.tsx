import { useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { SCENARIO_LIST } from '../scenarios';
import {
  useSimulationStore,
  type InspectorTab,
  type PlaybackSpeed,
} from '../engine/useSimulationStore';
import type { FaultConfig, ScenarioId } from '../engine/types';

const FAULT_OPTIONS: Array<{ key: keyof FaultConfig; label: string }> = [
  { key: 'cacheHit', label: 'Cache Hit' },
  { key: 'notSignedIn', label: '401 No Session' },
  { key: 'invalidSlotId', label: '400 Bad Slot' },
  { key: 'slotAlreadyTaken', label: '409 Slot Taken' },
  { key: 'paymentFails', label: 'Payment Fails' },
  { key: 'slowNetwork', label: 'Slow Network' },
  { key: 'disableAbort', label: 'Disable Abort (S2)' },
  { key: 'simulateServerError', label: '500 Server Err' },
];

export function ControlDock() {
  const {
    scenarioId,
    faults,
    events,
    currentStep,
    isPlaying,
    speed,
    inspectorTab,
    selectScenario,
    toggleFault,
    togglePlay,
    stepForward,
    stepBackward,
    seekStep,
    restart,
    setSpeed,
    setInspectorTab,
  } = useSimulationStore();

  const [showFaults, setShowFaults] = useState(false);

  const dockTabs: Array<{ id: 'scenario' | InspectorTab; label: string }> = [
    { id: 'scenario', label: 'Scenario' },
    { id: 'request', label: 'Info' },
    { id: 'code', label: 'Code' },
    { id: 'data', label: 'Data' },
    { id: 'log', label: 'Log' },
  ];

  const speeds: PlaybackSpeed[] = [0.5, 1, 2];

  return (
    <div className="dock-wrap" role="region" aria-label="Simulation controls">
      <div className="dock-row">
        <div className="dock-group">
          <label htmlFor="scenario-select" className="sr-only">
            Select scenario
          </label>
          <select
            id="scenario-select"
            className="dock-select"
            value={scenarioId}
            onChange={(e) => selectScenario(e.target.value as ScenarioId, true)}
          >
            {SCENARIO_LIST.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.code}: {sc.title} ({sc.slides})
              </option>
            ))}
          </select>

          {dockTabs.map((t) => {
            const isActive =
              t.id === 'scenario' ? showFaults : inspectorTab === t.id && !showFaults;
            return (
              <button
                key={t.id}
                type="button"
                className={`dock-tab ${isActive ? 'dock-tab--active' : ''}`}
                onClick={() => {
                  if (t.id === 'scenario') {
                    setShowFaults((v) => !v);
                  } else {
                    setInspectorTab(t.id);
                  }
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="dock-group">
          <button
            type="button"
            className="hud-btn"
            onClick={stepBackward}
            disabled={currentStep <= 0}
            aria-label="Step backward"
            title="Step backward (Left Arrow)"
          >
            <SkipBack size={13} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            className="hud-btn hud-btn--active"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
            title="Play / Pause (Space)"
          >
            {isPlaying ? (
              <Pause size={13} strokeWidth={1.5} />
            ) : (
              <Play size={13} strokeWidth={1.5} />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            className="hud-btn"
            onClick={stepForward}
            disabled={currentStep >= events.length - 1}
            aria-label="Step forward"
            title="Step forward (Right Arrow)"
          >
            <SkipForward size={13} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            className="hud-btn"
            onClick={() => restart(true)}
            aria-label="Restart scenario"
            title="Restart"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
          </button>

          <div className="dock-group" role="group" aria-label="Playback speed">
            {speeds.map((s) => (
              <button
                key={s}
                type="button"
                className={`dock-tab ${speed === s ? 'dock-tab--active' : ''}`}
                onClick={() => setSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="dock-scrubber">
        <span className="mono" style={{ fontSize: 11, color: 'var(--muted)', minWidth: 52 }}>
          {events.length > 0 ? `${currentStep + 1} / ${events.length}` : '0 / 0'}
        </span>
        <input
          type="range"
          className="dock-range"
          min={0}
          max={Math.max(0, events.length - 1)}
          value={currentStep}
          onChange={(e) => seekStep(Number(e.target.value))}
          aria-label="Timeline step scrubber"
        />
        <div className="dock-markers" aria-hidden="true">
          {events.map((ev, idx) => {
            const cls =
              idx === currentStep
                ? 'dock-marker dock-marker--active'
                : ev.status === 'err' || ev.status === 'aborted'
                  ? 'dock-marker dock-marker--err'
                  : idx < currentStep
                    ? 'dock-marker dock-marker--done'
                    : 'dock-marker';
            return (
              <button
                key={ev.id}
                type="button"
                className={cls}
                onClick={() => seekStep(idx)}
                tabIndex={-1}
                title={ev.label}
              />
            );
          })}
        </div>
      </div>

      {showFaults && (
        <div className="fault-strip" role="group" aria-label="Fault injection toggles">
          {FAULT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`fault-chip ${faults[opt.key] ? 'fault-chip--active' : ''}`}
              aria-pressed={faults[opt.key]}
              onClick={() => toggleFault(opt.key)}
            >
              {faults[opt.key] ? '[ON] ' : ''}
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
