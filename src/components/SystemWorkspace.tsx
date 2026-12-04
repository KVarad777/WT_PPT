import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { ARCH_NODES } from '../scenes/architectureGraph';
import { useSimulationStore } from '../engine/useSimulationStore';
import { SCENARIOS } from '../scenarios';
import { IsometricBoard } from './IsometricBoard';
import type { ActivePacket } from './PacketOverlay';

interface SystemWorkspaceProps {
  use2DFallback: boolean;
  reducedMotion: boolean;
}

export function SystemWorkspace({ use2DFallback, reducedMotion }: SystemWorkspaceProps) {
  const {
    scenarioId,
    events,
    currentStep,
    packetProgress,
    pulsingNodeId,
    selectedNodeId,
    selectNode,
    setHoverEntity,
  } = useSimulationStore();

  const currentEvent = events[currentStep];
  const scenarioMeta = SCENARIOS[scenarioId];

  const packets: ActivePacket[] = useMemo(() => {
    if (!currentEvent) return [];
    const list: ActivePacket[] = [
      {
        id: `${currentEvent.id}-main`,
        from: currentEvent.from,
        to: currentEvent.to,
        label: currentEvent.label,
        kind: currentEvent.status,
        progress: packetProgress,
      },
    ];
    if (currentEvent.parallelPacket) {
      list.push({
        id: `${currentEvent.id}-lane-b`,
        from: currentEvent.parallelPacket.from,
        to: currentEvent.parallelPacket.to,
        label: currentEvent.parallelPacket.label,
        kind: currentEvent.parallelPacket.status,
        progress: packetProgress,
      });
    }
    return list;
  }, [currentEvent, packetProgress]);

  return (
    <section
      id="system"
      className="system-overview-band"
      data-district="overview"
      aria-labelledby="system-heading"
    >
      <div className="story-copy interactive">
        <span className="eyebrow">
          {scenarioMeta.slides} · {scenarioMeta.code}: {scenarioMeta.title}
        </span>
        <h2 id="system-heading" className="slide-headline">
          Follow the <span className="serif-italic-accent">packet</span> across districts
        </h2>
        <p className="slide-sentence">{scenarioMeta.summary}</p>
        <div className="eyebrow" aria-hidden="true">
          Space: Play/Pause · ←/→: Step · Click any 3D object to inspect
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentEvent
          ? `Step ${currentStep + 1} of ${events.length}: ${currentEvent.label}. ${currentEvent.payload}`
          : ''}
      </div>

      {currentEvent?.laneSummary && (
        <div className="lane-pills interactive" aria-label="Parallel transaction lanes">
          <div className="lane-pill">
            <span>{currentEvent.laneSummary.laneA.label}</span>
            <span
              style={{
                color:
                  currentEvent.laneSummary.laneA.status === 'ok' ? 'var(--mint)' : 'var(--accent)',
              }}
            >
              {currentEvent.laneSummary.laneA.detail}
            </span>
          </div>
          <div className="lane-pill">
            <span>{currentEvent.laneSummary.laneB.label}</span>
            <span
              style={{
                color:
                  currentEvent.laneSummary.laneB.status === 'err'
                    ? 'var(--coral)'
                    : 'var(--accent)',
              }}
            >
              {currentEvent.laneSummary.laneB.detail}
            </span>
          </div>
        </div>
      )}

      {use2DFallback && (
        <div className="fallback-2d-wrap" aria-label="2D architecture fallback">
          <IsometricBoard
            selectedNodeId={selectedNodeId}
            activeFromId={currentEvent?.from ?? null}
            activeToId={currentEvent?.to ?? null}
            pulsingNodeId={pulsingNodeId}
            packets={packets}
            reducedMotion={reducedMotion}
            onHoverNode={(n) => setHoverEntity(n?.id ?? null, n?.title ?? null)}
            onSelectNode={(n) => selectNode(n.id)}
          />

          <div className="mobile-flow" aria-label="Mobile vertical request flow">
            {ARCH_NODES.map((node) => {
              const isActive = currentEvent?.to === node.id || currentEvent?.from === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`mobile-flow-node ${isActive ? 'mobile-flow-node--active' : ''}`}
                  onClick={() => selectNode(node.id)}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--bone)' }}>
                      {node.title}
                    </div>
                    <div className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
                      {node.subtitle}
                    </div>
                  </div>
                  {currentEvent?.to === node.id && (
                    <span className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
                      <ArrowRight size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {currentEvent.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
