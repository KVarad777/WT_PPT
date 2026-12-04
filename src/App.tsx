import { useState } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { HeroSection } from './components/HeroSection';
import { DomainSection } from './components/DomainSection';
import { IsometricBoard } from './components/IsometricBoard';
import { FooterSection } from './components/FooterSection';
import type { ArchNode } from './scenes/architectureGraph';
import './styles/sections.css';
import './styles/board.css';

export function App() {
  const [requestCount, setRequestCount] = useState(0);
  const [selectedNode, setSelectedNode] = useState<ArchNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<ArchNode | null>(null);

  const handleRunBooking = () => {
    setRequestCount((c) => c + 1);
    document.getElementById('system')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleExploreArchitecture = () => {
    document.getElementById('system')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <LayoutShell>
      <HeroSection
        requestCount={requestCount}
        onRunBooking={handleRunBooking}
        onExploreArchitecture={handleExploreArchitecture}
      />
      <DomainSection />
      <section id="system" className="system-section" aria-labelledby="system-heading">
        <div className="system-header">
          <div>
            <p className="eyebrow">Slides 03 – 12 · Interactive Architecture Board</p>
            <h2 id="system-heading" className="system-header__title">
              Follow one HTTP request across every slab
            </h2>
          </div>
        </div>
        <div className="system-workspace">
          <div className="board-viewport">
            {hoveredNode && (
              <div className="board-tooltip" role="status">
                <div className="board-tooltip__title">
                  {hoveredNode.title} · {hoveredNode.slides}
                </div>
                <div className="board-tooltip__body">{hoveredNode.role}</div>
              </div>
            )}
            <IsometricBoard
              selectedNodeId={selectedNode?.id ?? null}
              activeFromId={null}
              activeToId={null}
              pulsingNodeId={null}
              packets={[]}
              reducedMotion={false}
              onHoverNode={setHoveredNode}
              onSelectNode={setSelectedNode}
            />
          </div>
        </div>
      </section>
      <FooterSection />
    </LayoutShell>
  );
}
