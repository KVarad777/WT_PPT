import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useSimulationStore, type CameraFocusTarget } from '../../engine/useSimulationStore';

gsap.registerPlugin(ScrollTrigger);

export function useScrollCameraRail(enabled: boolean) {
  const setActiveDistrict = useSimulationStore((s) => s.setActiveDistrict);
  const freeExplore = useSimulationStore((s) => s.freeExplore);

  useEffect(() => {
    if (!enabled) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-district]'));
    const triggers = sections.map((el) => {
      const district = (el.dataset.district ?? 'overview') as CameraFocusTarget;
      return ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => {
          if (!freeExplore) setActiveDistrict(district);
        },
        onEnterBack: () => {
          if (!freeExplore) setActiveDistrict(district);
        },
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      triggers.forEach((t) => t.kill());
      lenis.destroy();
    };
  }, [enabled, freeExplore, setActiveDistrict]);
}
