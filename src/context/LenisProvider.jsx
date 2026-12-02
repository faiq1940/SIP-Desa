import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { LenisContext } from './lenisContextCore';

gsap.registerPlugin(ScrollTrigger, SplitText);

export function LenisProvider({ children }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const lenisRef = useRef(null);
  const locksRef = useRef(new Set());

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const onNativeScroll = () => {
        const y = window.scrollY || 0;
        const max = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        document.documentElement.style.setProperty(
          '--scroll-progress',
          String(Math.min(1, y / max)),
        );
        const nextScrolled = y > 260;
        setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      };
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => window.removeEventListener('scroll', onNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
      autoRaf: false,
    });

    lenisRef.current = lenis;

    const handleScroll = (instance) => {
      ScrollTrigger.update();
      const progress = Number.isFinite(instance?.progress) ? instance.progress : 0;
      document.documentElement.style.setProperty(
        '--scroll-progress',
        String(Math.max(0, Math.min(1, progress))),
      );
      const y = instance?.scroll ?? window.scrollY ?? 0;
      const nextScrolled = y > 260;
      setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
    };

    lenis.on('scroll', handleScroll);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let fontsCancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontsCancelled) {
          lenis.resize();
          ScrollTrigger.refresh();
        }
      });
    }

    return () => {
      fontsCancelled = true;
      gsap.ticker.remove(tick);
      lenis.off('scroll', handleScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const getLenis = useCallback(() => lenisRef.current, []);

  const scrollTo = useCallback((target = 0, options = {}) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(target, {
        duration: 1.05,
        ...options,
      });
      return;
    }

    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const lockScroll = useCallback((lockId = 'overlay') => {
    locksRef.current.add(lockId);
    if (lenisRef.current) {
      lenisRef.current.stop();
    } else if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
  }, []);

  const unlockScroll = useCallback((lockId = 'overlay') => {
    locksRef.current.delete(lockId);
    if (locksRef.current.size === 0) {
      if (lenisRef.current) {
        lenisRef.current.start();
      } else if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    }
  }, []);

  const refreshScroll = useCallback(() => {
    requestAnimationFrame(() => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    });
  }, []);

  const value = useMemo(
    () => ({
      getLenis,
      isScrolled,
      scrollTo,
      lockScroll,
      unlockScroll,
      refreshScroll,
    }),
    [getLenis, isScrolled, scrollTo, lockScroll, unlockScroll, refreshScroll],
  );

  return <LenisContext.Provider value={value}>{children}</LenisContext.Provider>;
}
