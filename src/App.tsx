import { useState } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { HeroSection } from './components/HeroSection';
import { DomainSection } from './components/DomainSection';
import { FooterSection } from './components/FooterSection';
import './styles/sections.css';

export function App() {
  const [requestCount, setRequestCount] = useState(0);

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
      <section id="system" className="section-border">
        <div className="section-container">
          <p className="eyebrow">System Architecture</p>
          <p>Isometric board placeholder.</p>
        </div>
      </section>
      <FooterSection />
    </LayoutShell>
  );
}
