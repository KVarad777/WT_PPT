import { Html } from '@react-three/drei';
import { ARCH_NODES, type NodeId } from './architectureGraph';
import { NODE_WORLD_POS } from './worldLayout';
import { useSimulationStore } from '../engine/useSimulationStore';

export function AnnotationsOverlay() {
  const hoveredNodeId = useSimulationStore((s) => s.hoveredNodeId);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const selectNode = useSimulationStore((s) => s.selectNode);
  const activeEvent = events[currentStep];

  const visibleNodeIds: NodeId[] = [];
  if (activeEvent) {
    visibleNodeIds.push(activeEvent.from);
    if (activeEvent.to !== activeEvent.from) {
      visibleNodeIds.push(activeEvent.to);
    }
  }
  if (hoveredNodeId && !visibleNodeIds.includes(hoveredNodeId)) {
    if (visibleNodeIds.length >= 2) {
      visibleNodeIds.shift();
    }
    visibleNodeIds.push(hoveredNodeId);
  }

  const fromPos = activeEvent ? NODE_WORLD_POS[activeEvent.from] : null;
  const toPos = activeEvent ? NODE_WORLD_POS[activeEvent.to] : null;
  const isClosePair =
    fromPos && toPos && Math.hypot(fromPos[0] - toPos[0], fromPos[2] - toPos[2]) < 3.4;

  return (
    <group>
      {visibleNodeIds.map((nodeId) => {
        const node = ARCH_NODES.find((n) => n.id === nodeId);
        if (!node) return null;
        const pos = NODE_WORLD_POS[nodeId];
        const isTarget = activeEvent?.to === nodeId;
        const yLift = isClosePair && isTarget ? 2.1 : 1.45;
        // Clamp X slightly inward so labels never poke outside the scene canvas rect
        const clampedX = Math.max(-9.2, Math.min(9.5, pos[0]));

        return (
          <Html
            key={nodeId}
            position={[clampedX, pos[1] + yLift, pos[2]]}
            center
            zIndexRange={[10, 15]}
            style={{ pointerEvents: 'auto' }}
          >
            <button
              type="button"
              onClick={() => selectNode(node.id)}
              className="scene-annotation-btn"
              style={{
                color: isTarget ? '#F5C542' : '#EDE7DB',
                maxWidth: '210px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              <span>
                {node.title} · <span style={{ color: '#9A9488' }}>{node.slides}</span>
              </span>
            </button>
          </Html>
        );
      })}
    </group>
  );
}
