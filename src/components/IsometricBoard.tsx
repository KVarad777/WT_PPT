import {
  ARCH_EDGES,
  ARCH_NODES,
  BOARD_VIEWBOX,
  PLATFORM_SLABS,
  buildEdgeSvgPath,
  isoToScreen,
  type ArchNode,
  type NodeId,
  type PlatformSlab,
} from '../scenes/architectureGraph';
import { PacketOverlay, type ActivePacket } from './PacketOverlay';

interface IsometricBoardProps {
  selectedNodeId: NodeId | null;
  activeFromId: NodeId | null;
  activeToId: NodeId | null;
  pulsingNodeId: NodeId | null;
  packets: ActivePacket[];
  reducedMotion: boolean;
  onHoverNode: (node: ArchNode | null) => void;
  onSelectNode: (node: ArchNode) => void;
}

function renderSlab(slab: PlatformSlab) {
  const p0 = isoToScreen(slab.x0, slab.y0, 0);
  const p1 = isoToScreen(slab.x1, slab.y0, 0);
  const p2 = isoToScreen(slab.x1, slab.y1, 0);
  const p3 = isoToScreen(slab.x0, slab.y1, 0);

  const b1 = isoToScreen(slab.x1, slab.y0, -slab.depth);
  const b2 = isoToScreen(slab.x1, slab.y1, -slab.depth);
  const b3 = isoToScreen(slab.x0, slab.y1, -slab.depth);

  const topPoints = `${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`;
  const rightSide = `${p1.x},${p1.y} ${p2.x},${p2.y} ${b2.x},${b2.y} ${b1.x},${b1.y}`;
  const leftSide = `${p3.x},${p3.y} ${p2.x},${p2.y} ${b2.x},${b2.y} ${b3.x},${b3.y}`;

  // Yellow tab anchored along the slab edge
  const tabAnchor =
    slab.tabSide === 'top-right'
      ? { x: (p0.x + p1.x) * 0.5 - 42, y: (p0.y + p1.y) * 0.5 - 10 }
      : slab.tabSide === 'bottom-left'
        ? { x: (p3.x + p2.x) * 0.5 - 56, y: (p3.y + p2.y) * 0.5 + 4 }
        : { x: (p0.x + p3.x) * 0.5 - 48, y: (p0.y + p3.y) * 0.5 - 10 };

  const tabWidth = Math.max(66, slab.label.length * 7.5 + 18);

  return (
    <g key={slab.id} aria-label={`${slab.label} platform`}>
      <polygon points={rightSide} fill="#0E1116" stroke="#232830" strokeWidth={1} />
      <polygon points={leftSide} fill="#10141A" stroke="#232830" strokeWidth={1} />
      <polygon points={topPoints} fill="#12151A" stroke="#232830" strokeWidth={1} />
      <g transform={`translate(${tabAnchor.x}, ${tabAnchor.y})`}>
        <rect
          x={0}
          y={0}
          width={tabWidth}
          height={18}
          rx={2}
          fill="#F5C542"
          stroke="#F5C542"
          strokeWidth={1}
        />
        <text
          x={tabWidth / 2}
          y={12}
          textAnchor="middle"
          fill="#0B0D10"
          fontFamily="var(--font-mono)"
          fontSize={10}
          fontWeight={500}
          letterSpacing="0.08em"
        >
          {slab.label}
        </text>
      </g>
    </g>
  );
}

export function IsometricBoard({
  selectedNodeId,
  activeFromId,
  activeToId,
  pulsingNodeId,
  packets,
  reducedMotion,
  onHoverNode,
  onSelectNode,
}: IsometricBoardProps) {
  return (
    <svg
      className="board-svg"
      viewBox={`0 0 ${BOARD_VIEWBOX.width} ${BOARD_VIEWBOX.height}`}
      role="img"
      aria-label="Isometric architecture board showing Clients, Edge, Node.js Backend, Data, External, and Platform-wide layers"
    >
      {/* Subtle isometric grid backdrop */}
      <defs>
        <pattern id="board-iso-grid" width="80" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 80 20 L 40 40 L 0 20 Z" fill="none" stroke="#171B21" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={BOARD_VIEWBOX.width} height={BOARD_VIEWBOX.height} fill="url(#board-iso-grid)" />

      {/* Platforms */}
      <g>{PLATFORM_SLABS.map(renderSlab)}</g>

      {/* Dashed hairline connection paths */}
      <g>
        {ARCH_EDGES.map((edge) => {
          const d = buildEdgeSvgPath(edge.from, edge.to);
          const isActive =
            (edge.from === activeFromId && edge.to === activeToId) ||
            (edge.from === activeToId && edge.to === activeFromId);
          return (
            <path
              key={edge.id}
              d={d}
              fill="none"
              stroke={isActive ? '#F5C542' : '#323944'}
              strokeWidth={isActive ? 1.5 : 1}
              strokeDasharray="4 4"
            />
          );
        })}
      </g>

      {/* Nodes */}
      <g>
        {ARCH_NODES.map((node) => {
          const pt = isoToScreen(node.ix, node.iy, 0);
          const isSelected = selectedNodeId === node.id;
          const isTarget = activeToId === node.id;
          const isSource = activeFromId === node.id;
          const border = isSelected || isTarget ? '#F5C542' : isSource ? '#8A8F98' : '#232830';

          return (
            <g
              key={node.id}
              className="board-node-group"
              transform={`translate(${pt.x}, ${pt.y})`}
              tabIndex={0}
              role="button"
              aria-label={`${node.title}: ${node.subtitle}`}
              onMouseEnter={() => onHoverNode(node)}
              onMouseLeave={() => onHoverNode(null)}
              onFocus={() => onHoverNode(node)}
              onBlur={() => onHoverNode(null)}
              onClick={() => onSelectNode(node)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode(node);
                }
              }}
            >
              {/* Small isometric anchor pin */}
              <circle cx={0} cy={0} r={3} fill={isTarget ? '#F5C542' : '#323944'} />
              {pulsingNodeId === node.id && (
                <rect
                  key={`pulse-${node.id}`}
                  className="node-arrival-pulse"
                  x={-node.w / 2 - 4}
                  y={-node.h / 2 - 4}
                  width={node.w + 8}
                  height={node.h + 8}
                  rx={4}
                  fill="none"
                  stroke="#F5C542"
                  strokeWidth={1}
                />
              )}
              <rect
                className="board-node-card"
                x={-node.w / 2}
                y={-node.h / 2}
                width={node.w}
                height={node.h}
                rx={3}
                fill="#171B21"
                stroke={border}
                strokeWidth={isSelected || isTarget ? 1.5 : 1}
              />
              <text
                x={-node.w / 2 + 10}
                y={-node.h / 2 + 19}
                fill="#E8E6E1"
                fontFamily="var(--font-sans)"
                fontSize={12}
                fontWeight={500}
              >
                {node.title}
              </text>
              <text
                x={-node.w / 2 + 10}
                y={-node.h / 2 + 34}
                fill="#8A8F98"
                fontFamily="var(--font-mono)"
                fontSize={9.5}
              >
                {node.subtitle}
              </text>
              {node.tables && (
                <text
                  x={-node.w / 2 + 10}
                  y={-node.h / 2 + 50}
                  fill="#F5C542"
                  fontFamily="var(--font-mono)"
                  fontSize={8.5}
                >
                  7 tables · ER model
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Travelling packets + fading trails */}
      <PacketOverlay packets={packets} reducedMotion={reducedMotion} />
    </svg>
  );
}
