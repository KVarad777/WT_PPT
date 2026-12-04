import { lazy, Suspense, useEffect, useState } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { HeroSection } from './components/HeroSection';
import { DomainSection } from './components/DomainSection';
import { SystemWorkspace } from './components/SystemWorkspace';
import { ControlDock } from './components/ControlDock';
import { LeftRail } from './components/LeftRail';
import { InspectorDrawer } from './components/InspectorDrawer';
import { FooterSection } from './components/FooterSection';
import { useSimulationStore } from './engine/useSimulationStore';
import { useScrollCameraRail } from './scenes/diorama/useScrollCameraRail';
import './styles/sections.css';
import './styles/board.css';

const DioramaStage = lazy(() => import('./scenes/diorama/DioramaStage'));
const DeepDivePanels = lazy(() => import('./components/DeepDivePanels'));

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
    isPlaying,
    requestCount,
    selectScenario,
    advanceFrame,
    togglePlay,
    stepForward,
    stepBackward,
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

  useScrollCameraRail(!use2DFallback);

  // Fade scroll section text smoothly as it approaches the 120px bottom dock safe-area
  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const updateDockFade = () => {
      const dockZoneTop = window.innerHeight - 135;
      const blocks = document.querySelectorAll<HTMLElement>('.story-copy');
      blocks.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top > dockZoneTop) {
          const dist = Math.min(1, (rect.top - dockZoneTop) / 90);
          el.style.opacity = String(Math.max(0.08, 1 - dist * 0.92));
        } else {
          el.style.opacity = '1';
        }
      });
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateDockFade);
    };

    updateDockFade();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  // Single 60fps simulation ticker driving both 3D packets and 2D fallback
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

  // Global keyboard shortcuts (Space = play/pause, Left/Right arrows = step)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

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
  }, [togglePlay, stepForward, stepBackward]);

  const scrollToSystem = () => {
    document.getElementById('system')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleRunBooking = () => {
    selectScenario('S3', true);
    scrollToSystem();
  };

  return (
    <LayoutShell>
      {!use2DFallback && (
        <Suspense fallback={<RingLoader />}>
          <DioramaStage />
        </Suspense>
      )}

      <div className="scrolly-root">
        <HeroSection
          requestCount={requestCount}
          onRunBooking={handleRunBooking}
          onExploreArchitecture={scrollToSystem}
        />
        <DomainSection />
        <SystemWorkspace use2DFallback={use2DFallback} reducedMotion={reducedMotion} />
        <Suspense
          fallback={
            <div className="story-band">
              <span className="eyebrow">Loading slide sections…</span>
            </div>
          }
        >
          <DeepDivePanels onNavigateToBoard={scrollToSystem} use2DFallback={use2DFallback} />
        </Suspense>
        <FooterSection />
      </div>

      <LeftRail />
      <ControlDock />
      <InspectorDrawer />
    </LayoutShell>
  );
}
