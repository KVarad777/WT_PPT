import { Html } from '@react-three/drei';
import { ARCH_NODES, type NodeId } from '../architectureGraph';
import { NODE_WORLD_POS } from './worldLayout';
import { useSimulationStore } from '../../engine/useSimulationStore';

export function AnnotationsOverlay() {
  const hoveredNodeId = useSimulationStore((s) => s.hoveredNodeId);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const selectNode = useSimulationStore((s) => s.selectNode);
  const activeEvent = events[currentStep];

  // Show at most 2 node labels (current node + next node), plus hovered if different
  // (The 3rd label during playback is the Packet payload tag in PacketTubesAndActors)
  const visibleNodeIds: NodeId[] = [];
  if (activeEvent) {
    visibleNodeIds.push(activeEvent.from);
    if (activeEvent.to !== activeEvent.from) {
      visibleNodeIds.push(activeEvent.to);
    }
  }
  if (hoveredNodeId && !visibleNodeIds.includes(hoveredNodeId)) {
    // Keep total <= 3 labels including packet payload when hovering
    if (visibleNodeIds.length >= 2) {
      visibleNodeIds.shift();
    }
    visibleNodeIds.push(hoveredNodeId);
  }

  // Simple collision push-apart if two visible nodes are close in X/Z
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

        return (
          <Html
            key={nodeId}
            position={[pos[0], pos[1] + yLift, pos[2]]}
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
