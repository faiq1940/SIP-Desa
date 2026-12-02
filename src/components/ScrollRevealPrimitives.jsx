import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { motion } from 'motion/react';
import { useLenis } from '../context/useLenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Wrapper transisi masuk/keluar halaman atau tab menggunakan Motion.
 * Memicu ScrollTrigger.refresh() setelah animasi masuk selesai agar posisi trigger akurat bersama Lenis.
 */
export function MotionPageEntrance({
  children,
  className = '',
  style,
  delay = 0,
}) {
  const { refreshScroll } = useLenis();

  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{
        duration: 0.38,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      onAnimationComplete={() => {
        refreshScroll();
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animasi judul & teks dengan GSAP SplitText + ScrollTrigger.
 * Kata/baris muncul satu per satu dari masker garis saat masuk halaman atau saat di-scroll.
 */
export function GsapSplitText({
  as: Tag = 'h1',
  text,
  className = '',
  mode = 'words',
  delay = 0,
  stagger = 0.045,
  duration = 0.68,
  yPercent = 112,
  triggerOnScroll = true,
  start = 'top 92%',
  style,
  ...rest
}) {
  const textRef = useRef(null);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || prefersReducedMotion()) return undefined;

    let split = null;
    const ctx = gsap.context(() => {
      split = SplitText.create(el, {
        type: mode === 'lines' ? 'lines' : 'lines,words',
        mask: 'lines',
        aria: 'auto',
      });

      const targets = mode === 'lines' ? split.lines : split.words;
      if (!targets || targets.length === 0) return;

      const tweenVars = {
        yPercent,
        opacity: 0,
        duration,
        stagger,
        delay,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      };

      if (triggerOnScroll) {
        tweenVars.scrollTrigger = {
          trigger: el,
          start,
          once: true,
        };
      }

      gsap.from(targets, tweenVars);
    }, el);

    return () => {
      split?.revert();
      ctx.revert();
    };
  }, [text, mode, delay, stagger, duration, yPercent, triggerOnScroll, start]);

  return (
    <Tag ref={textRef} key={text} className={className} style={style} {...rest}>
      {text}
    </Tag>
  );
}

/**
 * Mengungkap sekumpulan elemen teks, judul, atau kartu satu per satu saat di-scroll
 * menggunakan GSAP ScrollTrigger.batch.
 */
export function GsapScrollSequence({
  children,
  className = '',
  style,
  selector = '[data-gsap-reveal]',
  stagger = 0.09,
  duration = 0.62,
  y = 24,
  delay = 0,
  start = 'top 92%',
  triggerKey = '',
}) {
  const containerRef = useRef(null);

  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!root || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const targets = Array.from(root.querySelectorAll(selector));
      if (targets.length === 0) return;

      gsap.set(targets, { opacity: 0, y });

      ScrollTrigger.batch(targets, {
        start,
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration,
            delay,
            stagger,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            overwrite: true,
          });
        },
      });
    }, root);

    return () => ctx.revert();
  }, [selector, stagger, duration, y, delay, start, triggerKey]);

  return (
    <div ref={containerRef} className={className} style={style}>
      {children}
    </div>
  );
}
