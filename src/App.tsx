import { lazy, Suspense } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { HeroSection } from './components/HeroSection';
import { DomainSection } from './components/DomainSection';
import { SystemWorkspace } from './components/SystemWorkspace';
import { FooterSection } from './components/FooterSection';
import { useSimulationStore } from './engine/useSimulationStore';
import './styles/sections.css';
import './styles/board.css';

const DeepDivePanels = lazy(() => import('./components/DeepDivePanels'));

export function App() {
  const requestCount = useSimulationStore((s) => s.requestCount);
  const selectScenario = useSimulationStore((s) => s.selectScenario);

  const scrollToSystem = () => {
    document.getElementById('system')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRunBooking = () => {
    selectScenario('S3', true);
    scrollToSystem();
  };

  return (
    <LayoutShell>
      <HeroSection
        requestCount={requestCount}
        onRunBooking={handleRunBooking}
        onExploreArchitecture={scrollToSystem}
      />
      <DomainSection />
      <SystemWorkspace />
      <Suspense
        fallback={
          <section className="section-border">
            <div className="section-container">
              <p className="eyebrow">Loading slide deep dives…</p>
            </div>
          </section>
        }
      >
        <DeepDivePanels onNavigateToBoard={scrollToSystem} />
      </Suspense>
      <FooterSection />
    </LayoutShell>
  );
}
