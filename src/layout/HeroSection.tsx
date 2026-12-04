import { useEffect, useState } from 'react';
import { ArrowDownRight, Play } from 'lucide-react';
import { useSimulationStore } from '../engine/useSimulationStore';

interface HeroSectionProps {
  requestCount: number;
  onRunBooking: () => void;
  onExploreArchitecture: () => void;
}

function formatClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function HeroSection({
  requestCount,
  onRunBooking,
  onExploreArchitecture,
}: HeroSectionProps) {
  const [clockText, setClockText] = useState(() => formatClock(new Date()));
  const setMode = useSimulationStore((s) => s.setMode);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatClock(new Date()));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section
      id="hero"
      className="story-band hero-band"
      data-district="overview"
      aria-labelledby="hero-title"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <span className="eyebrow">Web Technologies · Slides 01 – 12</span>

        <h1 id="hero-title" className="hero__headline">
          How does one <span className="serif-italic-accent">booking</span> travel through the
          stack?
        </h1>

        <p className="hero__subline">React, Express and a database, one request at a time.</p>

        <div className="hero__actions">
          <button type="button" className="pill-btn pill-btn--primary" onClick={onRunBooking}>
            <Play size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Run the booking</span>
          </button>

          <button type="button" className="pill-btn" onClick={onExploreArchitecture}>
            <span>Explore the architecture</span>
            <ArrowDownRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="pill-btn pill-btn--sm"
            onClick={() => setMode('try', 'search')}
          >
            Try it yourself
          </button>
        </div>
      </div>

      <div className="hero__telemetry-line" aria-label="Live simulation telemetry">
        <span>
          CLOCK <strong>{clockText}</strong>
        </span>
        <span>
          REQUESTS <strong>{String(requestCount).padStart(4, '0')}</strong>
        </span>
        <span>
          MODE <strong>IN-BROWSER · ZERO NETWORK</strong>
        </span>
      </div>
    </section>
  );
}
