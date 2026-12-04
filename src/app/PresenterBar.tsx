import { useSimulationStore } from '../engine/useSimulationStore';

const PRESENTER_CAPTIONS = [
  'Ready: press Space to search "Dermatology" via GET /api/doctors.',
  '1/7 · Search "Dermatology" -> React encodes query -> DB returns Dr. Meera Iyer.',
  '2/7 · Pick Dr. Meera Iyer (#103) -> GET /api/slots loads free time chips.',
  '3/7 · Pick slot #46 -> confirm screen with session-verified Patient A (#7).',
  '4/7 · Book slot -> 201 Created + transaction COMMIT + notification sent.',
  '5/7 · Patient B added -> Book both at once on slot #42 -> one 201 and one 409!',
  '6/7 · Failure tour: signed out -> requireLogin catches missing token with 401.',
  '7/7 · Inspect live Database tables -> press Space or R to reset demo.',
];

export function PresenterBar() {
  const {
    presenterActive,
    presenterStep,
    advancePresenterStep,
    resetDemoData,
    setPresenterActive,
  } = useSimulationStore();

  if (!presenterActive) return null;

  return (
    <div className="presenter-caption" role="status" aria-live="polite">
      <span>{PRESENTER_CAPTIONS[presenterStep] ?? PRESENTER_CAPTIONS[0]}</span>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        <button
          type="button"
          className="pill-btn pill-btn--sm pill-btn--primary"
          onClick={advancePresenterStep}
        >
          Next (Space)
        </button>
        <button
          type="button"
          className="pill-btn pill-btn--sm"
          onClick={() => {
            resetDemoData();
            setPresenterActive(false);
          }}
        >
          Reset (R)
        </button>
      </div>
    </div>
  );
}
