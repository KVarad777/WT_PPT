import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { CustomCursor } from './CustomCursor';

interface LayoutShellProps {
  children: ReactNode;
}

export function HonestyBadge({ inHeader = false }: { inHeader?: boolean }) {
  return (
    <div
      className={`honesty-pill ${inHeader ? 'honesty-pill--header' : ''}`}
      role="status"
      aria-label="Conceptual simulation. Not Practo's actual infrastructure or source code."
    >
      <ShieldAlert size={13} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
      <span>Conceptual simulation. Not Practo&apos;s actual infrastructure or source code.</span>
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

          <nav aria-label="Primary sections">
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
