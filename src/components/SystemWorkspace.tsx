import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Crosshair, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ARCH_NODES,
  BOARD_VIEWBOX,
  getNodeById,
  isoToScreen,
  type ArchNode,
} from '../scenes/architectureGraph';
import { useSimulationStore } from '../engine/useSimulationStore';
import { SCENARIOS } from '../scenarios';
import { IsometricBoard } from './IsometricBoard';
import { InspectorDrawer } from './InspectorDrawer';
import { ControlDock } from './ControlDock';
import type { ActivePacket } from './PacketOverlay';

interface CameraState {
  x: number;
  y: number;
  scale: number;
}

const DEFAULT_CAMERA: CameraState = { x: 0, y: 0, scale: 1 };

export function SystemWorkspace() {
  const {
    scenarioId,
    events,
    currentStep,
    packetProgress,
    isPlaying,
    pulsingNodeId,
    selectedNodeId,
    followPacket,
    advanceFrame,
    selectNode,
    setFollowPacket,
    togglePlay,
    stepForward,
    stepBackward,
  } = useSimulationStore();

  const [hoveredNode, setHoveredNode] = useState<ArchNode | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [camera, setCamera] = useState<CameraState>(DEFAULT_CAMERA);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ px: number; py: number; camX: number; camY: number } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.code === 'Space' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBackward();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, stepForward, stepBackward]);

  const currentEvent = events[currentStep];
  const scenarioMeta = SCENARIOS[scenarioId];

  // Focus-on-step camera transition when Follow Packet is active
  useEffect(() => {
    if (!followPacket || !currentEvent || isDragging) return;
    const targetNode = getNodeById(currentEvent.to);
    const pt = isoToScreen(targetNode.ix, targetNode.iy, 0);
    const dx = BOARD_VIEWBOX.width / 2 - pt.x;
    const dy = BOARD_VIEWBOX.height / 2 - pt.y;
    const targetScale = 1.25;

    setCamera({
      x: Math.max(-340, Math.min(340, dx * 0.55)),
      y: Math.max(-220, Math.min(220, dy * 0.55)),
      scale: targetScale,
    });
  }, [followPacket, currentEvent, isDragging]);

  const handleResetView = () => {
    setFollowPacket(false);
    setCamera(DEFAULT_CAMERA);
  };

  const adjustZoom = (delta: number) => {
    setCamera((prev) => ({
      ...prev,
      scale: Number(Math.max(0.75, Math.min(2.1, prev.scale + delta)).toFixed(2)),
    }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, select, input, .dock-wrap, .board-hud')) {
      return;
    }
    setIsDragging(true);
    dragStartRef.current = {
      px: e.clientX,
      py: e.clientY,
      camX: camera.x,
      camY: camera.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.px;
    const dy = e.clientY - dragStartRef.current.py;
    setCamera((prev) => ({
      ...prev,
      x: Math.max(-460, Math.min(460, dragStartRef.current!.camX + dx)),
      y: Math.max(-320, Math.min(320, dragStartRef.current!.camY + dy)),
    }));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey && camera.scale === 1) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    adjustZoom(delta);
  };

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
        <div className="eyebrow" aria-hidden="true">
          Space: Play/Pause · ←/→: Step
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentEvent
          ? `Step ${currentStep + 1} of ${events.length}: ${currentEvent.label}. ${currentEvent.payload}`
          : ''}
      </div>

      <div className="system-workspace">
        {/* Desktop Isometric Board */}
        <div
          ref={viewportRef}
          className="board-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          {hoveredNode && (
            <div className="board-tooltip" role="status">
              <div className="board-tooltip__title">
                {hoveredNode.title} · {hoveredNode.slides}
              </div>
              <div className="board-tooltip__body">{hoveredNode.role}</div>
            </div>
          )}

          <div className="board-hud" role="toolbar" aria-label="Camera controls">
            <button
              type="button"
              className={`hud-btn ${followPacket ? 'hud-btn--active' : ''}`}
              aria-pressed={followPacket}
              onClick={() => setFollowPacket(!followPacket)}
              title="Follow active request node"
            >
              <Crosshair size={13} strokeWidth={1.5} />
              <span>Follow packet</span>
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={() => adjustZoom(0.15)}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn size={13} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={() => adjustZoom(-0.15)}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut size={13} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={handleResetView}
              title="Reset camera view"
            >
              <Maximize2 size={13} strokeWidth={1.5} />
              <span>Reset view ({Math.round(camera.scale * 100)}%)</span>
            </button>
          </div>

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

          <motion.div
            className="board-camera"
            animate={{ x: camera.x, y: camera.y, scale: camera.scale }}
            transition={
              isDragging || reducedMotion
                ? { duration: 0 }
                : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            }
          >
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
          </motion.div>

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
