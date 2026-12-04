import { Html } from '@react-three/drei';
import { ARCH_NODES, type NodeId, type PlatformId } from '../architectureGraph';
import { NODE_WORLD_POS } from './worldLayout';
import { useSimulationStore } from '../../engine/useSimulationStore';

const ANNOTATED_NODES: NodeId[] = [
  'client-desktop',
  'client-mobile',
  'edge-lb',
  'edge-tls',
  'edge-cache',
  'edge-gateway',
  'api-express',
  'mod-search',
  'mod-appointment',
  'mod-payment',
  'mod-notification',
  'db-primary',
  'db-backups',
  'ext-comms',
  'ext-payment',
  'plat-monitoring',
];

function isDistrictFocused(
  nodePlatform: PlatformId,
  activeDistrict: PlatformId | 'overview',
  isActiveStepNode: boolean,
): boolean {
  if (isActiveStepNode) return true;
  if (activeDistrict === 'overview') return true;
  return nodePlatform === activeDistrict;
}

export function AnnotationsOverlay() {
  const activeDistrict = useSimulationStore((s) => s.activeDistrict);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const selectNode = useSimulationStore((s) => s.selectNode);
  const activeEvent = events[currentStep];

  return (
    <group>
      {ANNOTATED_NODES.map((nodeId) => {
        const node = ARCH_NODES.find((n) => n.id === nodeId);
        if (!node) return null;
        const pos = NODE_WORLD_POS[nodeId];
        const isStepActive = activeEvent?.to === nodeId || activeEvent?.from === nodeId;
        const focused = isDistrictFocused(node.platform, activeDistrict, isStepActive);
        const opacity = activeDistrict === 'overview' && !isStepActive ? 0.65 : focused ? 1 : 0.2;

        return (
          <Html
            key={nodeId}
            position={[pos[0], pos[1] + 1.45, pos[2]]}
            center
            distanceFactor={16}
            style={{
              pointerEvents: opacity > 0.4 ? 'auto' : 'none',
              opacity,
              transition: 'opacity 300ms ease',
            }}
          >
            <button
              type="button"
              onClick={() => selectNode(node.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                background: 'transparent',
                border: 'none',
                padding: 0,
                color: isStepActive ? '#F5C542' : '#EDE7DB',
                fontFamily: 'var(--font-mono)',
                fontSize: '9.5px',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: '999px',
                  background: 'rgba(10, 10, 10, 0.78)',
                  letterSpacing: '0.06em',
                }}
              >
                {node.title} · <span style={{ color: '#9A9488' }}>{node.slides}</span>
              </span>
              <span
                aria-hidden="true"
                style={{
                  width: 1,
                  height: 16,
                  background: isStepActive ? '#F5C542' : 'rgba(237, 231, 219, 0.35)',
                }}
              />
            </button>
          </Html>
        );
      })}
    </group>
  );
}
