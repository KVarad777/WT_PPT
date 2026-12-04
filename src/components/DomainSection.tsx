interface DomainStep {
  title: string;
  description: string;
  roles: string;
  verified: boolean;
}

const DOMAIN_STEPS: DomainStep[] = [
  {
    title: 'Search',
    description: 'Filter specialty, city, or consultation mode via GET query.',
    roles: 'Patient · Platform',
    verified: true,
  },
  {
    title: 'Compare',
    description: 'Inspect clinic, consultation fee, and verified reviews.',
    roles: 'Patient · Doctor or clinic',
    verified: true,
  },
  {
    title: 'Slots',
    description: 'Fetch free slots; abort stale requests when switching fast.',
    roles: 'Patient · Clinic · Platform',
    verified: false,
  },
  {
    title: 'Book',
    description: 'Claim one slot inside an atomic transaction and notify.',
    roles: 'Patient · Platform · Clinic',
    verified: false,
  },
];

function HandDrawnArrow() {
  return (
    <svg
      width="28"
      height="16"
      viewBox="0 0 28 16"
      fill="none"
      aria-hidden="true"
      style={{ alignSelf: 'center', flexShrink: 0 }}
    >
      <path
        d="M2 9 C9 6, 17 11, 25 8 M20 4 L26 8 L20 12"
        stroke="#F5C542"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DomainSection() {
  return (
    <section
      id="domain"
      className="story-band story-band--right story-band--compact"
      data-district="clients"
      aria-labelledby="domain-heading"
    >
      <div className="story-copy interactive" style={{ maxWidth: 780 }}>
        <span className="eyebrow">Slide 02 · Domain Flow</span>
        <h2 id="domain-heading" className="slide-headline">
          Four beats from <span className="serif-italic-accent">search</span> to slot
        </h2>
        <p className="slide-sentence">
          Public discovery behaviour is verified from Practo&apos;s public Book page; slot locking
          and transactional internals below are conceptual teaching models.
        </p>

        <div className="domain-flow" role="list">
          {DOMAIN_STEPS.map((step, idx) => (
            <div
              key={step.title}
              role="listitem"
              style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}
            >
              <div className="domain-item">
                <span
                  className={`domain-item__tag ${
                    step.verified ? 'domain-item__tag--verified' : 'domain-item__tag--conceptual'
                  }`}
                >
                  {step.verified ? 'Verified · Public Book page' : 'Conceptual'}
                </span>
                <h3 className="domain-item__title">{step.title}</h3>
                <p className="domain-item__desc">{step.description}</p>
                <span className="eyebrow" style={{ fontSize: 10 }}>
                  {step.roles}
                </span>
              </div>
              {idx < DOMAIN_STEPS.length - 1 && <HandDrawnArrow />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
