import { ArrowRight, CalendarCheck2, Clock, Scale, Search } from 'lucide-react';

interface DomainStep {
  number: string;
  title: string;
  description: string;
  roles: Array<{ label: string; primary?: boolean }>;
  basis: 'Verified from Practo’s public Book page' | 'Conceptual';
  icon: typeof Search;
}

const DOMAIN_STEPS: DomainStep[] = [
  {
    number: '01',
    title: 'Search',
    description:
      'Filter doctors and clinics by specialty, city, or consultation mode via GET query parameters.',
    roles: [{ label: 'Patient', primary: true }, { label: 'Platform' }],
    basis: 'Verified from Practo’s public Book page',
    icon: Search,
  },
  {
    number: '02',
    title: 'Compare',
    description:
      'Inspect clinic location, consultation fee, experience, and verified patient review summaries.',
    roles: [{ label: 'Patient', primary: true }, { label: 'Doctor or clinic' }],
    basis: 'Verified from Practo’s public Book page',
    icon: Scale,
  },
  {
    number: '03',
    title: 'Slots',
    description:
      'Fetch free time slots per clinic and date; abort stale in-flight fetches when switching doctors.',
    roles: [
      { label: 'Patient', primary: true },
      { label: 'Doctor or clinic' },
      { label: 'Platform' },
    ],
    basis: 'Conceptual',
    icon: Clock,
  },
  {
    number: '04',
    title: 'Book',
    description:
      'Claim a single free slot inside an atomic database transaction and dispatch booking confirmation.',
    roles: [
      { label: 'Patient', primary: true },
      { label: 'Platform' },
      { label: 'Doctor or clinic' },
    ],
    basis: 'Conceptual',
    icon: CalendarCheck2,
  },
];

export function DomainSection() {
  return (
    <section id="domain" className="section-border" aria-labelledby="domain-heading">
      <div className="section-container">
        <div className="domain-header">
          <div>
            <p className="eyebrow">Slide 02 · Booking Domain Flow</p>
            <h2 id="domain-heading" className="domain-header__title">
              Four stages from discovery to confirmed slot
            </h2>
          </div>

          <div className="domain-legend">
            <span className="tag-badge tag-badge--verified">
              Verified from Practo&apos;s public Book page
            </span>
            <span className="tag-badge tag-badge--conceptual">Conceptual stack simulation</span>
          </div>
        </div>

        <div className="domain-strip" role="list">
          {DOMAIN_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isVerified = step.basis.startsWith('Verified');
            return (
              <article key={step.number} className="domain-step" role="listitem">
                <div className="domain-step__top">
                  <span className="domain-step__num">
                    STEP {step.number}
                    {idx < DOMAIN_STEPS.length - 1 ? (
                      <ArrowRight
                        size={11}
                        strokeWidth={1.5}
                        style={{ marginLeft: 6, verticalAlign: 'middle' }}
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <span
                    className={`tag-badge ${isVerified ? 'tag-badge--verified' : 'tag-badge--conceptual'}`}
                    style={{ padding: '2px 6px', fontSize: '10px' }}
                  >
                    {isVerified ? 'Public Book page' : 'Conceptual'}
                  </span>
                </div>

                <h3 className="domain-step__title">
                  <Icon size={17} strokeWidth={1.5} color="var(--accent)" aria-hidden="true" />
                  <span>{step.title}</span>
                </h3>

                <p className="domain-step__desc">{step.description}</p>

                <div className="domain-step__roles" aria-label={`Actors in ${step.title}`}>
                  {step.roles.map((r) => (
                    <span
                      key={r.label}
                      className={`role-chip ${r.primary ? '' : 'role-chip--muted'}`}
                    >
                      {r.label}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
