import { lazy, Suspense, useEffect, useState } from 'react';
import { LayoutShell } from './layout/LayoutShell';
import { HeroSection } from './layout/HeroSection';
import { DomainSection } from './layout/DomainSection';
import { FallbackScene2D } from './layout/SystemWorkspace';
import { ControlDock } from './layout/ControlDock';
import { LeftRail } from './layout/LeftRail';
import { InspectorDrawer } from './layout/InspectorDrawer';
import { FooterSection } from './layout/FooterSection';
import { MockBookingApp } from './app/MockBookingApp';
import { useSimulationStore } from './engine/useSimulationStore';
import { useScrollCameraRail } from './scene/useScrollCameraRail';
import './styles/sections.css';
import './styles/board.css';

const DioramaStage = lazy(() => import('./scene/DioramaStage'));
const DeepDivePanels = lazy(() => import('./layout/DeepDivePanels'));

function RingLoader() {
  return (
    <div className="ring-loader" role="status" aria-label="Loading 3D architecture diorama">
      <div className="ring-loader__circle" />
      <span className="eyebrow">Assembling diorama…</span>
    </div>
  );
}

export function App() {
  const {
    mode,
    isPlaying,
    requestCount,
    inspectorOpen,
    domainStepIndex,
    presenterActive,
    selectScenario,
    advanceFrame,
    togglePlay,
    stepForward,
    stepBackward,
    setDomainStepIndex,
    advancePresenterStep,
    resetDemoData,
    setPresenterActive,
  } = useSimulationStore();

  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mqMobile = window.matchMedia('(max-width: 900px)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setIsMobile(mqMobile.matches);
      setReducedMotion(mqMotion.matches);
    };
    sync();
    mqMobile.addEventListener('change', sync);
    mqMotion.addEventListener('change', sync);
    return () => {
      mqMobile.removeEventListener('change', sync);
      mqMotion.removeEventListener('change', sync);
    };
  }, []);

  const use2DFallback = isMobile || reducedMotion;

  useScrollCameraRail(!use2DFallback && mode === 'watch');

  // 60fps simulation engine loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(64, now - lastTs);
      lastTs = now;
      advanceFrame(delta, reducedMotion);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, reducedMotion, advanceFrame]);

  // Keyboard navigation: Presenter (Space=next, R=reset) or Watch (Space=play/pause, Arrows=step)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (mode === 'try' && presenterActive) {
        if (e.code === 'Space' && tag !== 'button' && tag !== 'a') {
          e.preventDefault();
          advancePresenterStep();
          return;
        }
        if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          resetDemoData();
          setPresenterActive(false);
          return;
        }
      }

      if (e.code === 'Space' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBackward();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    presenterActive,
    togglePlay,
    stepForward,
    stepBackward,
    advancePresenterStep,
    resetDemoData,
    setPresenterActive,
  ]);

  const scrollToDomain = () => {
    document.getElementById('domain')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleRunBooking = () => {
    selectScenario('S3', true);
    scrollToDomain();
  };

  return (
    <LayoutShell>
      <div className={`stage-grid ${inspectorOpen ? 'stage-grid--with-inspector' : ''}`}>
        {/* 1. LEFT COLUMN: Watch narrative OR Try-It working booking app */}
        <div className="stage-left">
          <div className="stage-left__inner">
            {mode === 'try' ? (
              <MockBookingApp />
            ) : (
              <>
                <HeroSection
                  requestCount={requestCount}
                  onRunBooking={handleRunBooking}
                  onExploreArchitecture={scrollToDomain}
                />
                <DomainSection />
                <Suspense
                  fallback={
                    <div className="story-band">
                      <span className="eyebrow">Loading slide sections…</span>
                    </div>
                  }
                >
                  <DeepDivePanels
                    onNavigateToBoard={scrollToDomain}
                    use2DFallback={use2DFallback}
                  />
                </Suspense>
                <FooterSection />
              </>
            )}
          </div>
        </div>

        {/* Seam step indicator (1-4 dots between text & scene columns) */}
        {mode === 'watch' && (
          <div className="seam-dots" aria-label="Domain stage indicator">
            {[0, 1, 2, 3].map((dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                className={`seam-dot ${domainStepIndex === dotIdx ? 'seam-dot--active' : ''}`}
                aria-label={`Domain step ${dotIdx + 1}`}
                onClick={() => {
                  setDomainStepIndex(dotIdx);
                  scrollToDomain();
                }}
              />
            ))}
          </div>
        )}

        {/* 2. RIGHT STICKY SCENE REGION: 3D Canvas / 2D Fallback + Left Rail + 72px Dock */}
        <section id="system" className="stage-scene" aria-label="Interactive infrastructure scene">
          <div className="scene-canvas-host">
            {use2DFallback ? (
              <FallbackScene2D reducedMotion={reducedMotion} />
            ) : (
              <Suspense fallback={<RingLoader />}>
                <DioramaStage />
              </Suspense>
            )}
            <LeftRail />
          </div>

          <div className="scene-dock-bar">
            <ControlDock />
          </div>
        </section>

        {/* 3. DEDICATED INSPECTOR COLUMN (340px, shrinks scene region instead of overlapping) */}
        <InspectorDrawer />
      </div>
    </LayoutShell>
  );
}
