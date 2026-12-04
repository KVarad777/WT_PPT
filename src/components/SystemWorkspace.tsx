import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ARCH_NODES, type ArchNode } from '../scenes/architectureGraph';
import { useSimulationStore } from '../engine/useSimulationStore';
import { SCENARIOS } from '../scenarios';
import { IsometricBoard } from './IsometricBoard';
import { InspectorDrawer } from './InspectorDrawer';
import { ControlDock } from './ControlDock';
import type { ActivePacket } from './PacketOverlay';

export function SystemWorkspace() {
  const {
    scenarioId,
    events,
    currentStep,
    packetProgress,
    isPlaying,
    pulsingNodeId,
    selectedNodeId,
    advanceFrame,
    selectNode,
  } = useSimulationStore();

  const [hoveredNode, setHoveredNode] = useState<ArchNode | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(64, now - lastTs);
      lastTs = now;
      advanceFrame(delta, reducedMotion);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, reducedMotion, advanceFrame]);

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
    <section id="system" className="system-section" aria-labelledby="system-heading">
      <div className="system-header">
        <div>
          <p className="eyebrow">
            {scenarioMeta.slides} · {scenarioMeta.code}: {scenarioMeta.title}
          </p>
          <h2 id="system-heading" className="system-header__title">
            {scenarioMeta.summary}
          </h2>
        </div>
      </div>

      <div className="system-workspace">
        {/* Desktop Isometric Board */}
        <div className="board-viewport">
          {hoveredNode && (
            <div className="board-tooltip" role="status">
              <div className="board-tooltip__title">
                {hoveredNode.title} · {hoveredNode.slides}
              </div>
              <div className="board-tooltip__body">{hoveredNode.role}</div>
            </div>
          )}

          {currentEvent?.laneSummary && (
            <div className="lane-overlay" aria-label="Parallel transaction lanes">
              <div className="eyebrow">Parallel Transaction Lanes (Slot #42)</div>
              <div className="lane-row">
                <span>{currentEvent.laneSummary.laneA.label}</span>
                <span className={`lane-row__status--${currentEvent.laneSummary.laneA.status}`}>
                  {currentEvent.laneSummary.laneA.detail}
                </span>
              </div>
              <div className="lane-row">
                <span>{currentEvent.laneSummary.laneB.label}</span>
                <span className={`lane-row__status--${currentEvent.laneSummary.laneB.status}`}>
                  {currentEvent.laneSummary.laneB.detail}
                </span>
              </div>
            </div>
          )}

          <IsometricBoard
            selectedNodeId={selectedNodeId}
            activeFromId={currentEvent?.from ?? null}
            activeToId={currentEvent?.to ?? null}
            pulsingNodeId={pulsingNodeId}
            packets={packets}
            reducedMotion={reducedMotion}
            onHoverNode={setHoveredNode}
            onSelectNode={(n) => selectNode(n.id)}
          />

          <ControlDock />
        </div>

        {/* Mobile Flat Vertical Flow Replacement */}
        <div className="mobile-flow" aria-label="Architecture vertical request flow">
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
                  <div className="mono" style={{ fontSize: 12, color: 'var(--text)' }}>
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
          <ControlDock />
        </div>

        <InspectorDrawer />
      </div>
    </section>
  );
}
