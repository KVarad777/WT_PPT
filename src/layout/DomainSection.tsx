import { useSimulationStore } from '../engine/useSimulationStore';
import type { NodeId } from '../scene/architectureGraph';

interface DomainStep {
  title: string;
  description: string;
  roles: string;
  verified: boolean;
  highlightNode: NodeId;
  highlightLabel: string;
}

const DOMAIN_STEPS: DomainStep[] = [
  {
    title: 'Search',
    description: 'Filter specialty, city, or consultation mode via GET query.',
    roles: 'Patient · Platform',
    verified: true,
    highlightNode: 'mod-search',
    highlightLabel: 'Doctor Search Module',
  },
  {
    title: 'Compare',
    description: 'Inspect clinic, consultation fee, and verified reviews.',
    roles: 'Patient · Doctor or clinic',
    verified: true,
    highlightNode: 'client-desktop',
    highlightLabel: 'React Desktop Browser',
  },
  {
    title: 'Slots',
    description: 'Fetch free slots; abort stale requests when switching fast.',
    roles: 'Patient · Clinic · Platform',
    verified: false,
    highlightNode: 'edge-gateway',
    highlightLabel: 'API Gateway Arch',
  },
  {
    title: 'Book',
    description: 'Claim one slot inside an atomic transaction and notify.',
    roles: 'Patient · Platform · Clinic',
    verified: false,
    highlightNode: 'mod-appointment',
    highlightLabel: 'Appointment Stamping Press',
  },
];

export function DomainSection() {
  const domainStepIndex = useSimulationStore((s) => s.domainStepIndex);
  const setDomainStepIndex = useSimulationStore((s) => s.setDomainStepIndex);
  const setHoverEntity = useSimulationStore((s) => s.setHoverEntity);
  const setMode = useSimulationStore((s) => s.setMode);

  const activateStep = (idx: number, step: DomainStep) => {
    setDomainStepIndex(idx);
    setHoverEntity(step.highlightNode, step.highlightLabel);
  };

  return (
    <section
      id="domain"
      className="story-band"
      data-district="clients"
      aria-labelledby="domain-heading"
    >
      <span className="eyebrow">Slide 02 · Domain Flow</span>
      <h2 id="domain-heading" className="slide-headline">
        Four beats from <span className="serif-italic-accent">search</span> to slot
      </h2>
      <p className="slide-sentence">
        Hover or focus a stage below to highlight the matching 3D entity in the diorama.
      </p>

      <div className="domain-vertical-list" role="list">
        {DOMAIN_STEPS.map((step, idx) => {
          const active = domainStepIndex === idx;
          return (
            <div
              key={step.title}
              role="listitem"
              tabIndex={0}
              className={`domain-vertical-step ${active ? 'domain-vertical-step--active' : ''}`}
              onMouseEnter={() => activateStep(idx, step)}
              onMouseLeave={() => setHoverEntity(null, null)}
              onFocus={() => activateStep(idx, step)}
              onClick={() => activateStep(idx, step)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  activateStep(idx, step);
                }
              }}
            >
              <div className="domain-item__top">
                <h3 className="domain-item__title">
                  {idx + 1}. {step.title}
                </h3>
                <span
                  className={`domain-item__tag ${
                    step.verified ? 'domain-item__tag--verified' : 'domain-item__tag--conceptual'
                  }`}
                >
                  {step.verified ? 'Verified · Public Book page' : 'Conceptual'}
                </span>
              </div>
              <p className="domain-item__desc">{step.description}</p>
              <span className="eyebrow" style={{ fontSize: 10 }}>
                {step.roles}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mini-pill-row">
        <button
          type="button"
          className="pill-btn pill-btn--sm"
          onClick={() => setMode('try', 'search')}
        >
          Try it in the mock app
        </button>
      </div>
    </section>
  );
}
