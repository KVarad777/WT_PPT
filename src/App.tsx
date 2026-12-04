import { LayoutShell } from './components/LayoutShell';
import { HeroSection } from './components/HeroSection';
import { DomainSection } from './components/DomainSection';
import { SystemWorkspace } from './components/SystemWorkspace';
import { FooterSection } from './components/FooterSection';
import { useSimulationStore } from './engine/useSimulationStore';
import './styles/sections.css';
import './styles/board.css';

export function App() {
  const requestCount = useSimulationStore((s) => s.requestCount);
  const selectScenario = useSimulationStore((s) => s.selectScenario);

  const handleRunBooking = () => {
    selectScenario('S3', true);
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
      <SystemWorkspace />
      <FooterSection />
    </LayoutShell>
  );
}
