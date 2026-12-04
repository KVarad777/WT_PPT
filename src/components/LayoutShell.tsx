import { useState, type ReactNode } from 'react';
import { Info, ShieldAlert } from 'lucide-react';
import { CustomCursor } from './CustomCursor';

interface LayoutShellProps {
  children: ReactNode;
}

export function HonestyBadge({ inHeader = false }: { inHeader?: boolean }) {
  const [popoverOpen, setPopoverOpen] = useState(false);

  if (!inHeader) {
    return (
      <div
        className="honesty-pill"
        role="status"
        aria-label="Conceptual simulation. Not Practo's actual infrastructure or source code."
      >
        <ShieldAlert size={13} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
        <span>Conceptual simulation. Not Practo&apos;s actual infrastructure or source code.</span>
      </div>
    );
  }

  return (
    <div className="honesty-wrap">
      <div
        className="honesty-pill honesty-pill--header"
        role="status"
        aria-label="Conceptual simulation. Not Practo's actual infrastructure or source code."
      >
        <ShieldAlert size={13} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
        <span>Conceptual simulation. Not Practo&apos;s actual infrastructure or source code.</span>
      </div>

      <button
        type="button"
        className="circle-btn honesty-info-btn"
        aria-label="Simulation disclaimer"
        aria-expanded={popoverOpen}
        onClick={() => setPopoverOpen((v) => !v)}
        title="Conceptual simulation disclaimer"
      >
        <Info size={14} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
      </button>

      {popoverOpen && (
        <div className="honesty-popover" role="dialog" aria-label="Honesty notice">
          Conceptual simulation. Not Practo&apos;s actual infrastructure or source code.
        </div>
      )}
    </div>
  );
}

export function LayoutShell({ children }: LayoutShellProps) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div className="film-grain" aria-hidden="true" />
      <CustomCursor />

      <header className="top-nav">
        <div className="top-nav__inner">
          <a href="#hero" className="wordmark" aria-label="Practo Request Journey home">
            <span>PRACTO</span>
            <span className="wordmark__slash" aria-hidden="true">
              /
            </span>
            <span>REQUEST JOURNEY</span>
          </a>

          <nav className="top-nav__center" aria-label="Primary sections">
            <ul className="top-nav__links">
              <li>
                <a href="#domain" className="top-nav__link">
                  Domain
                </a>
              </li>
              <li>
                <a href="#system" className="top-nav__link">
                  Diorama
                </a>
              </li>
              <li>
                <a href="#deep-dives" className="top-nav__link">
                  Slides 4–12
                </a>
              </li>
              <li>
                <a href="#references" className="top-nav__link">
                  Refs
                </a>
              </li>
            </ul>
          </nav>

          <HonestyBadge inHeader />
        </div>
      </header>

      <main id="main-content">{children}</main>
    </div>
  );
}
