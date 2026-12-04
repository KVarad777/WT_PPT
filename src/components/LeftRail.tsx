import { Crosshair, Maximize2, Orbit, PanelRight } from 'lucide-react';
import { useSimulationStore } from '../engine/useSimulationStore';

export function LeftRail() {
  const {
    followPacket,
    freeExplore,
    inspectorOpen,
    setFollowPacket,
    setFreeExplore,
    setActiveDistrict,
    setInspectorOpen,
  } = useSimulationStore();

  return (
    <aside className="left-icon-rail" aria-label="Viewport and inspector tools">
      <button
        type="button"
        className={`circle-btn ${followPacket ? 'circle-btn--active' : ''}`}
        aria-pressed={followPacket}
        aria-label="Follow active packet"
        title="Follow active packet (dims outside 3-entity window)"
        onClick={() => setFollowPacket(!followPacket)}
      >
        <Crosshair size={14} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        className={`circle-btn ${freeExplore ? 'circle-btn--active' : ''}`}
        aria-pressed={freeExplore}
        aria-label="Toggle 3D orbit mode"
        title="Orbit 3D (free camera rotation)"
        onClick={() => {
          const next = !freeExplore;
          setFreeExplore(next);
          if (!next) setActiveDistrict('overview');
        }}
      >
        <Orbit size={14} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        className={`circle-btn ${inspectorOpen ? 'circle-btn--active' : ''}`}
        aria-pressed={inspectorOpen}
        aria-label="Toggle inspector sheet"
        title="Inspect request, code, DB and logs"
        onClick={() => setInspectorOpen(!inspectorOpen)}
      >
        <PanelRight size={14} strokeWidth={1.5} />
      </button>

      <button
        type="button"
        className="circle-btn"
        aria-label="Reset camera view"
        title="Reset camera view"
        onClick={() => {
          setFollowPacket(false);
          setFreeExplore(false);
          setActiveDistrict('overview');
        }}
      >
        <Maximize2 size={14} strokeWidth={1.5} />
      </button>
    </aside>
  );
}
