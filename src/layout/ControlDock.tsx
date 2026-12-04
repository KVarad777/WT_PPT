import { useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, SlidersHorizontal } from 'lucide-react';
import { SCENARIO_LIST } from '../scenarios';
import {
  useSimulationStore,
  type PlaybackSpeed,
  type TrySpeed,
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
    mode,
    scenarioId,
    faults,
    events,
    currentStep,
    isPlaying,
    speed,
    trySpeed,
    selectScenario,
    toggleFault,
    togglePlay,
    stepForward,
    stepBackward,
    restart,
    setSpeed,
    setTrySpeed,
  } = useSimulationStore();

  const [showFaults, setShowFaults] = useState(false);
  const speeds: PlaybackSpeed[] = [0.5, 1, 2];
  const trySpeeds: Array<{ id: TrySpeed; label: string }> = [
    { id: 'realtime', label: 'Realtime' },
    { id: 'slowmo', label: 'Slow-mo' },
  ];

  return (
    <div className="dock-pill-bar" role="region" aria-label="Simulation controls">
      {showFaults && (
        <div className="dock-fault-popover" role="group" aria-label="Fault injection toggles">
          {FAULT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`pill-btn pill-btn--sm ${faults[opt.key] ? 'pill-btn--active' : ''}`}
              aria-pressed={faults[opt.key]}
              onClick={() => toggleFault(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <div className="dock-cluster">
        {mode === 'try' ? (
          <div className="dock-speed-group" role="group" aria-label="Try-it packet speed">
            {trySpeeds.map((ts) => (
              <button
                key={ts.id}
                type="button"
                className={`pill-btn pill-btn--sm ${trySpeed === ts.id ? 'pill-btn--active' : ''}`}
                onClick={() => setTrySpeed(ts.id)}
              >
                {ts.label}
              </button>
            ))}
          </div>
        ) : (
          <>
            <label htmlFor="scenario-select" className="sr-only">
              Select scenario
            </label>
            <select
              id="scenario-select"
              className="dock-select-pill"
              value={scenarioId}
              onChange={(e) => selectScenario(e.target.value as ScenarioId, true)}
            >
              {SCENARIO_LIST.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.code}: {sc.title}
                </option>
              ))}
            </select>
          </>
        )}

        <button
          type="button"
          className="circle-btn"
          onClick={stepBackward}
          disabled={currentStep <= 0}
          aria-label="Previous step"
          title="Previous step (Left Arrow)"
        >
          <SkipBack size={14} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          className="circle-btn circle-btn--primary"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
          title="Play / Pause"
        >
          {isPlaying ? (
            <Pause size={14} strokeWidth={1.75} />
          ) : (
            <Play size={14} strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          className="circle-btn"
          onClick={stepForward}
          disabled={currentStep >= events.length - 1}
          aria-label="Next step"
          title="Next step (Right Arrow)"
        >
          <SkipForward size={14} strokeWidth={1.5} />
        </button>

        <button
          type="button"
          className="circle-btn"
          onClick={() => restart(true)}
          aria-label="Restart scenario"
          title="Restart"
        >
          <RotateCcw size={13} strokeWidth={1.5} />
        </button>

        {mode === 'watch' && (
          <div className="dock-speed-group" role="group" aria-label="Playback speed">
            {speeds.map((s) => (
              <button
                key={s}
                type="button"
                className={`pill-btn pill-btn--sm ${speed === s ? 'pill-btn--active' : ''}`}
                onClick={() => setSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          className={`pill-btn pill-btn--sm ${showFaults ? 'pill-btn--active' : ''}`}
          onClick={() => setShowFaults((v) => !v)}
          aria-expanded={showFaults}
        >
          <SlidersHorizontal size={12} strokeWidth={1.5} />
          <span>Faults</span>
        </button>
      </div>
    </div>
  );
}
