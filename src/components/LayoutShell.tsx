import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';

interface LayoutShellProps {
  children: ReactNode;
}

export function HonestyBadge({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className="honesty-bar"
      role="status"
      aria-label="Conceptual simulation. Not Practo's actual infrastructure or source code."
    >
      <ShieldAlert size={13} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
      <span>
        {compact
          ? "Conceptual simulation — not Practo's code"
          : "Conceptual simulation. Not Practo's actual infrastructure or source code."}
      </span>
    </div>
  );
}

export function LayoutShell({ children }: LayoutShellProps) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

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
                  System Board
                </a>
              </li>
              <li>
                <a href="#deep-dives" className="top-nav__link">
                  Deep Dives
                </a>
              </li>
              <li>
                <a href="#references" className="top-nav__link">
                  References
                </a>
              </li>
            </ul>
          </nav>

          <HonestyBadge />
        </div>
      </header>

      <main id="main-content">{children}</main>
    </div>
  );
}
