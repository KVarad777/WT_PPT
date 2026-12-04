import { useEffect, useState } from 'react';
import { ArrowDownRight, Play } from 'lucide-react';
import { HonestyBadge } from './LayoutShell';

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

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatClock(new Date()));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      {/* Faint isometric grid line-art behind hero (zero gradients) */}
      <svg
        className="hero__grid-bg"
        width="100%"
        height="100%"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id="iso-hero-grid" width="64" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 64 16 L 32 32 L 0 16 Z"
              fill="none"
              stroke="#232830"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#iso-hero-grid)" />
      </svg>

      <div className="hero__inner">
        <div>
          <div className="hero__eyebrow-row">
            <span className="eyebrow">Web Technologies Case Study</span>
            <span className="hero__slide-tag">Slides 01 – 12</span>
          </div>

          <h1 id="hero-title" className="hero__headline">
            How does one <span className="hero__headline-accent">booking</span> travel through the
            stack?
          </h1>

          <p className="hero__subline">React, Express and a database, one request at a time.</p>

          <div className="hero__actions">
            <button type="button" className="btn btn--primary" onClick={onRunBooking}>
              <Play size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Run the booking</span>
            </button>
            <button type="button" className="btn" onClick={onExploreArchitecture}>
              <span>Explore the architecture</span>
              <ArrowDownRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div className="hero__mobile-honesty">
            <HonestyBadge />
          </div>
        </div>

        <aside className="hero__telemetry" aria-label="Live simulation telemetry">
          <div className="hero__telemetry-row">
            <span className="hero__telemetry-key">Sim Clock</span>
            <span className="hero__telemetry-val">{clockText}</span>
          </div>
          <div className="hero__telemetry-row">
            <span className="hero__telemetry-key">Requests Emitted</span>
            <span className="hero__telemetry-val">{String(requestCount).padStart(4, '0')} REQ</span>
          </div>
          <div className="hero__telemetry-row">
            <span className="hero__telemetry-key">Runtime Mode</span>
            <span className="hero__telemetry-val">IN-BROWSER / ZERO NETWORK</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
