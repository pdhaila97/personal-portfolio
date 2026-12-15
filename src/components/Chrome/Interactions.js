import React, { useEffect, useRef } from 'react';
import './Interactions.css';
import { isFinePointer, prefersReducedMotion } from '../../lib/hooks';

const INTERACTIVE = 'a, button, [role="button"], .interactive, input, select, textarea, [data-cursor]';
const SOFT_SPRING = 'cubic-bezier(0.2, 0.9, 0.25, 1)';

const haptic = (pattern = 8) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate && !prefersReducedMotion()) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {
      /* ignore */
    }
  }
};

/**
 * Custom cursor (dot + lagging ring), click ripples, magnetic buttons.
 * The real system cursor is never hidden — the overlay is pure garnish.
 */
const Interactions = () => {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);
  const ripplesRef = useRef(null);

  // ----- Cursor + magnetics -----
  useEffect(() => {
    if (!isFinePointer() || prefersReducedMotion()) return undefined;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    document.documentElement.classList.add('has-custom-cursor');

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let frames = 0;
    let raf;
    let running = true;

    const loop = () => {
      if (!running) return;
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      if (++frames % 3 === 0) {
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(loop);
    };

    const onMove = e => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.opacity = '1';
      ring.style.opacity = '1';
    };

    const onOver = e => {
      const target = e.target.closest(INTERACTIVE);
      const textCard = e.target.closest('[data-cursor="view"]');
      if (textCard) {
        ring.classList.add('is-view');
        label.textContent = textCard.dataset.cursorLabel || 'view';
        ring.classList.toggle('is-plain', textCard.dataset.cursor === 'view');
        return;
      }
      label.textContent = '';
      ring.classList.remove('is-view');
      ring.classList.toggle('is-link', Boolean(target));
    };

    const onDown = () => ring.classList.add('is-down');
    const onUp = () => ring.classList.remove('is-down');
    const onLeave = () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };
    const onVisibility = () => {
      running = !document.hidden;
      if (running) raf = requestAnimationFrame(loop);
      else cancelAnimationFrame(raf);
    };

    // Magnetic buttons: pull the button toward the cursor.
    const magnets = Array.from(document.querySelectorAll('[data-magnetic]'));
    const magnetHandlers = magnets.map(el => {
      const strength = Number(el.dataset.magnetic) || 0.28;
      const move = e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * strength;
        const dy = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        el.style.transition = `transform 120ms ${SOFT_SPRING}`;
      };
      const leave = () => {
        el.style.transition = `transform 600ms cubic-bezier(0.34, 1.56, 0.64, 1)`;
        el.style.transform = 'translate3d(0,0,0)';
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return { el, move, leave };
    });

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      magnetHandlers.forEach(({ el, move, leave }) => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      });
    };
  }, []);

  // ----- Click ripples (event-delegated so any element gets the juice) -----
  useEffect(() => {
    const layer = ripplesRef.current;
    const reduce = prefersReducedMotion();
    const onClick = e => {
      const target = e.target.closest(INTERACTIVE);
      const x = e.clientX || (target ? target.getBoundingClientRect().left + target.offsetWidth / 2 : 0);
      const y = e.clientY || (target ? target.getBoundingClientRect().top + target.offsetHeight / 2 : 0);

      if (target && !reduce) {
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        layer.appendChild(ripple);
        setTimeout(() => ripple.remove(), 750);
      }
      haptic(target ? 6 : 4);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return (
    <>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true">
        <span ref={labelRef} className="cursor-ring__label" />
      </div>
      <div ref={ripplesRef} className="ripple-layer" aria-hidden="true" />
    </>
  );
};

export default Interactions;
