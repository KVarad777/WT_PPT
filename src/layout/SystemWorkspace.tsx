import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { ARCH_NODES } from '../scene/architectureGraph';
import { useSimulationStore } from '../engine/useSimulationStore';
import { IsometricBoard } from '../scene/IsometricBoard';
import type { ActivePacket } from '../scene/PacketOverlay';

interface FallbackScene2DProps {
  reducedMotion: boolean;
}

export function FallbackScene2D({ reducedMotion }: FallbackScene2DProps) {
  const {
    events,
    currentStep,
    packetProgress,
    pulsingNodeId,
    selectedNodeId,
    selectNode,
    setHoverEntity,
  } = useSimulationStore();

  const currentEvent = events[currentStep];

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
  );
}
