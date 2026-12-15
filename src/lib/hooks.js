import { useEffect, useRef, useState } from 'react';

const mq = query => (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia(query)
  : { matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });

export const prefersReducedMotion = () => mq('(prefers-reduced-motion: reduce)').matches;

export const isFinePointer = () => mq('(hover: hover) and (pointer: fine)').matches;

/** Attach a single shared IntersectionObserver that toggles `.is-visible`. */
let io;
const revealObserver = () => {
  if (io) return io;
  if (typeof IntersectionObserver === 'undefined') return { observe() {}, unobserve() {} };
  io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        } else if (entry.boundingClientRect.top < 0) {
          // Already scrolled past (e.g. a lazy chunk mounting mid-viewport).
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
  );
  return io;
};

/** Register any [data-reveal] elements inside `root` (used by lazy chunks too). */
export const observeReveals = root => {
  if (!root || typeof IntersectionObserver === 'undefined') return;
  const nodes = root.matches('[data-reveal]')
    ? [root, ...root.querySelectorAll('[data-reveal]')]
    : Array.from(root.querySelectorAll('[data-reveal]'));
  const observer = revealObserver();
  nodes.forEach(n => observer.observe(n));
};

/** Reveal-on-scroll for a container's [data-reveal] descendants. */
export const useReveal = deps => {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const nodes = root.matches('[data-reveal]')
      ? [root, ...root.querySelectorAll('[data-reveal]')]
      : Array.from(root.querySelectorAll('[data-reveal]'));
    const observer = revealObserver();
    nodes.forEach(n => observer.observe(n));
    return () => nodes.forEach(n => observer.unobserve(n));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps || []);
  return ref;
};

/** Tracks vertical scroll position (rAF-throttled). */
export const useScrollY = () => {
  const [y, setY] = useState(0);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        setY(window.scrollY);
        raf = 0;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return y;
};

/** Which section id is currently in view (scroll-position based, deterministic). */
export const NAV_OFFSET = 0.35;

export const navHeight = () =>
  parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 76;

export const useActiveSection = (ids, offset = NAV_OFFSET) => {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    let raf = 0;

    const compute = () => {
      raf = 0;
      // The "current" section is the last one whose top has crossed the reading line.
      // Sections must be queried in DOM order, never sorted by content height.
      const nodes = ids.map(id => document.getElementById(id)).filter(Boolean);
      const line = navHeight() + window.innerHeight * offset;
      let current = ids[0];
      let top0 = null;
      nodes.forEach((el, index) => {
        const top = el.getBoundingClientRect().top;
        if (index === 0) top0 = top;
        if (top <= line) current = ids[index];
      });
      // Safety: above the first section we are always "home".
      if (top0 !== null && top0 > -1) current = ids[0];
      // At the very bottom of the page, the last section wins even if it's short.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids[ids.length - 1];
      }
      setActive(current);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };

    // First measurement can land before fonts/images settle (or even mid-layout),
    // so we measure now *and* again once the page has had a chance to stabilise.
    compute();
    const timers = [300, 900, 2000].map(delay => setTimeout(compute, delay));
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', compute);
    document.fonts && document.fonts.ready && document.fonts.ready.then(compute);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('load', compute);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join('|'), offset]);

  return active;
};

/** Animate a number from 0 → value once the element is visible. */
export const useCountUp = (value, duration = 1600) => {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const node = ref.current;
    const target = Number(value) || 0;
    if (!node || prefersReducedMotion()) {
      setDisplay(target);
      return undefined;
    }
    let raf = 0;
    let start = 0;
    const step = ts => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setDisplay(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting) {
          raf = requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return [ref, display];
};

/** Content-aware windowed typewriter. */
export const useTypewriter = (words = [], { type = 65, erase = 32, hold = 1600 } = {}) => {
  const [text, setText] = useState('');
  const [wordIndex, setWordIndex] = useState(0);
  const list = words.filter(Boolean);

  useEffect(() => {
    if (!list.length) return undefined;
    if (prefersReducedMotion()) {
      setText(list.join(' · '));
      return undefined;
    }
    const current = list[wordIndex % list.length];
    let timer;

    if (text === current) {
      timer = setTimeout(() => setText(current.slice(0, -1)), hold);
    } else if (current.startsWith(text)) {
      timer = setTimeout(() => setText(current.slice(0, text.length + 1)), type + Math.random() * 45);
    } else {
      timer = setTimeout(
        () => {
          if (text.length === 0) {
            setWordIndex(i => (i + 1) % list.length);
          } else {
            setText(current.slice(0, text.length - 1));
          }
        },
        text.length === 0 ? 280 : erase
      );
    }
    return () => clearTimeout(timer);
  }, [text, wordIndex, list, type, erase, hold]);

  return text;
};

/** rAF loop helper that only runs while `enabled`. */
export const useRafLoop = (cb, enabled = true) => {
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    if (!enabled) return undefined;
    let raf;
    const loop = ts => {
      cbRef.current(ts);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
};

/** Smooth scroll to an element id, respecting the sticky nav. */
export const scrollToId = id => {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - navHeight() - 12;
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
};
