import { sampleEdgePoint, type NodeId } from '../scenes/architectureGraph';

export type PacketKind = 'flight' | 'ok' | 'err' | 'aborted';

export interface ActivePacket {
  id: string;
  from: NodeId;
  to: NodeId;
  label: string;
  kind: PacketKind;
  progress: number;
}

interface PacketOverlayProps {
  packets: ActivePacket[];
  reducedMotion: boolean;
}

function getPacketColor(kind: PacketKind): string {
  switch (kind) {
    case 'ok':
      return '#4ADE80';
    case 'err':
    case 'aborted':
      return '#F87171';
    case 'flight':
    default:
      return '#F5C542';
  }
}

export function PacketOverlay({ packets, reducedMotion }: PacketOverlayProps) {
  return (
    <g aria-hidden="true">
      {packets.map((pkt) => {
        const color = getPacketColor(pkt.kind);
        const effectiveProgress = reducedMotion ? 1 : pkt.progress;
        const head = sampleEdgePoint(pkt.from, pkt.to, effectiveProgress);
        const trailOffsets = reducedMotion ? [] : [0.06, 0.12, 0.18];

        return (
          <g key={pkt.id}>
            {trailOffsets.map((offset, idx) => {
              const t = Math.max(0, effectiveProgress - offset);
              if (t <= 0 || effectiveProgress <= 0.02) return null;
              const pt = sampleEdgePoint(pkt.from, pkt.to, t);
              const opacity = 0.45 - idx * 0.13;
              const radius = 3.5 - idx * 0.7;
              return (
                <circle
                  key={`${pkt.id}-trail-${offset}`}
                  cx={0}
                  cy={0}
                  r={radius}
                  fill={color}
                  style={{
                    transform: `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0)`,
                    opacity,
                  }}
                />
              );
            })}

            <g
              style={{
                transform: `translate3d(${head.x.toFixed(1)}px, ${head.y.toFixed(1)}px, 0)`,
              }}
            >
              <rect
                x={-28}
                y={-11}
                width={56}
                height={22}
                rx={3}
                fill={color}
                stroke="#0B0D10"
                strokeWidth={1}
              />
              <text
                x={0}
                y={3.5}
                textAnchor="middle"
                fill="#0B0D10"
                fontFamily="var(--font-mono)"
                fontSize={9}
                fontWeight={600}
              >
                {pkt.label.slice(0, 8)}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}
