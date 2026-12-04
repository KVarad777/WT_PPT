import { HonestyBadge } from './LayoutShell';

interface ReferenceEntry {
  id: string;
  label: string;
  url: string;
}

const REFERENCES: ReferenceEntry[] = [
  {
    id: '[1]',
    label: 'Practo Public Book Consultation Page (User Flow Reference)',
    url: 'https://www.practo.com/consult',
  },
  {
    id: '[2]',
    label: 'Practo Public Doctors Directory (Search & Slots UI)',
    url: 'https://www.practo.com/doctors',
  },
  {
    id: '[3]',
    label: 'React Documentation — Managing State & Effects',
    url: 'https://react.dev/learn/synchronizing-with-effects',
  },
  {
    id: '[4]',
    label: 'MDN Web Docs — encodeURIComponent & URLSearchParams',
    url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent',
  },
  {
    id: '[5]',
    label: 'MDN Web Docs — AbortController for Cancelling Fetch Requests',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
  },
  {
    id: '[6]',
    label: 'Express.js — Routing & Writing Middleware',
    url: 'https://expressjs.com/en/guide/using-middleware.html',
  },
  {
    id: '[7]',
    label: 'Express.js — Error Handling Middleware',
    url: 'https://expressjs.com/en/guide/error-handling.html',
  },
  {
    id: '[8]',
    label: 'PostgreSQL Documentation — Transactions & Row-Level Locking',
    url: 'https://www.postgresql.org/docs/current/tutorial-transactions.html',
  },
  {
    id: '[9]',
    label: 'PostgreSQL Documentation — Unique & Check Constraints',
    url: 'https://www.postgresql.org/docs/current/ddl-constraints.html',
  },
  {
    id: '[10]',
    label: 'MDN Web Docs — HTTP Status Codes (200, 201, 400, 401, 409, 500)',
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status',
  },
  {
    id: '[11]',
    label: 'OWASP — Broken Object Level Authorization & Session Identity',
    url: 'https://owasp.org/API-Security/',
  },
  {
    id: '[12]',
    label: 'Vitest & OpenTelemetry Concepts — Testing & Observability',
    url: 'https://vitest.dev/guide/',
  },
];

export function FooterSection() {
  return (
    <footer id="references" className="site-footer" aria-labelledby="references-heading">
      <div className="section-container">
        <div className="footer-grid">
          <div>
            <p className="eyebrow">Honesty &amp; Presentation Scope</p>
            <h2 id="references-heading" className="footer-title">
              PRACTO / REQUEST JOURNEY
            </h2>
            <p className="footer-note">
              Built for a university Web Technologies presentation. Every architecture slab, Express
              middleware chain, SQL transaction, and ER table shown here is a conceptual teaching
              model; Practo has not publicly disclosed its production source code or internal
              infrastructure.
            </p>
            <HonestyBadge />
          </div>

          <div>
            <p className="eyebrow" style={{ marginBottom: '12px' }}>
              Slide References [1] – [12]
            </p>
            <ol className="ref-list">
              {REFERENCES.map((ref) => (
                <li key={ref.id} className="ref-item">
                  <span className="ref-item__idx">{ref.id}</span>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ref-item__link"
                  >
                    {ref.label}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </footer>
  );
}
