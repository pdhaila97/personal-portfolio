import React, { useEffect, useRef, useState } from 'react';
import Icon from '../../Icons';
import Profile from '../../Assets/Images/Profile.jpg';
import { useCountUp, isFinePointer, prefersReducedMotion, scrollToId } from '../../lib/hooks';
import './Hero.css';

const Stat = ({ value, suffix, label }) => {
  const [ref, display] = useCountUp(value);
  return (
    <div className="hero__stat" ref={ref}>
      <span className="hero__stat-value">
        {display}
        <em>{suffix}</em>
      </span>
      <span className="hero__stat-label">{label}</span>
    </div>
  );
};

/** Character-by-character entrance for a once-off, GPU-friendly reveal. */
const Reveal = ({ text, delay = 0 }) =>
  text.split('').map((ch, i) => (
    <span
      key={`${ch}-${i}`}
      className="hero__char"
      style={{ '--i': i, '--d': `${delay + i * 28}ms` }}
    >
      {ch === ' ' ? '\u00A0' : ch}
    </span>
  ));

/**
 * Deterministic PRNG so scatter rings render identically on every load
 * (and we can clip the portrait to it exactly).
 */
const seeded = seed => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

/** Answers "how long have you been working?" without inventing content. */
const yearsOfExperience = (experience = []) => {
  const years = experience
    .map(e => {
      const yearsIn = String(e.date || '').match(/\d{4}/g);
      return yearsIn ? Number(yearsIn[0]) : null;
    })
    .filter(Boolean);
  if (!years.length) return null;
  const span = new Date().getFullYear() - Math.min(...years);
  return span > 0 ? span : null;
};

const Hero = ({ config }) => {
  const { aboutMe = {}, intro = {}, experience = [], skills = [] } = config;
  const [typed, setTyped] = useState('');
  const stageRef = useRef(null);
  const portraitRef = useRef(null);
  const words = (intro.typewriter && intro.typewriter.length ? intro.typewriter : ['Software Engineer']).filter(Boolean);
  const nameParts = String(aboutMe.name || 'Prakhar Singh Dhaila').trim().split(/\s+/);
  const firstName = nameParts.shift() || '';
  const lastName = nameParts.join(' ');

  // Windowed typewriter with a blinking caret.
  useEffect(() => {
    if (prefersReducedMotion() || words.length < 1) {
      setTyped(words.join(' · '));
      return undefined;
    }
    let timeout;
    let word = 0;
    let len = 0;
    let deleting = false;
    const tick = () => {
      const current = words[word % words.length];
      if (!deleting) {
        len += 1;
        setTyped(current.slice(0, len));
        if (len === current.length) {
          deleting = true;
          timeout = setTimeout(tick, 1700);
          return;
        }
        timeout = setTimeout(tick, 62 + Math.random() * 45);
      } else {
        len -= 1;
        setTyped(current.slice(0, Math.max(len, 0)));
        if (len <= 0) {
          deleting = false;
          word += 1;
          timeout = setTimeout(tick, 260);
          return;
        }
        timeout = setTimeout(tick, 30);
      }
    };
    timeout = setTimeout(tick, 650);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3D parallax on the portrait (pointer only).
  useEffect(() => {
    if (!isFinePointer() || prefersReducedMotion()) return undefined;
    const stage = stageRef.current;
    const portrait = portraitRef.current;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    const loop = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      portrait.style.transform = `rotateX(${(-cy * 9).toFixed(2)}deg) rotateY(${(cx * 12).toFixed(2)}deg)`;
      raf = requestAnimationFrame(loop);
    };
    const onMove = e => {
      const r = stage.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width / 2)) / r.width;
      ty = (e.clientY - (r.top + r.height / 2)) / r.height;
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
    };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const years = yearsOfExperience(experience);
  const stats = [
    years && { value: years, suffix: '+', label: 'Years building' },
    experience.length && { value: experience.length, suffix: '', label: 'Roles held' },
    { value: (skills || []).length, suffix: '', label: 'Tools & skills' },
    { value: 100, suffix: '%', label: 'Craft & care' },
  ].filter(Boolean).slice(0, 4);

  const rand = seeded(42);
  const petals = Array.from({ length: 26 }, (_, i) => {
    const dots = 8 + Math.floor(rand() * 10);
    const radius = 144 + rand() * 10;
    const ring = Array.from({ length: dots }, (_, d) => {
      const a = (d / dots) * Math.PI * 2 + i * 0.17;
      const r = radius;
      return `${(180 + Math.cos(a) * r).toFixed(1)},${(180 + Math.sin(a) * r).toFixed(1)}`;
    });
    return { i, ring: ring.join(' ') };
  });

  return (
    <section className="hero" id="home" aria-label="Introduction">
      <div className="container hero__grid">
        <div className="hero__copy">
          <span className="chip hero__status">
            <span className="chip-dot" />
            Open to new opportunities
          </span>

          <p className="hero__hello">
            <span className="hero__wave" role="img" aria-label="waving hand">
              👋
            </span>
            Hello, I&apos;m
          </p>

          <h1 className="hero__title">
            <span className="hero__line">
              <Reveal text={firstName} />
            </span>
            <span className="hero__line hero__line--accent">
              <Reveal text={lastName} delay={220} />
            </span>
          </h1>

          <p className="hero__role">
            <span className="hero__role-prefix mono">&gt;_</span>
            <span className="hero__typed">{typed}</span>
            <span className="hero__caret" aria-hidden="true" />
          </p>

          {aboutMe.about && <p className="hero__lead">{aboutMe.about}</p>}

          <div className="hero__cta">
            <a
              href="#contact"
              className="btn btn-primary"
              data-magnetic="0.22"
              onClick={e => {
                e.preventDefault();
                scrollToId('contact');
              }}
            >
              <span>Let&apos;s talk</span>
              <Icon name="arrowUpRight" />
              <span className="btn-shine" />
            </a>
            <button
              type="button"
              className="btn btn-ghost"
              data-magnetic="0.16"
              onClick={() => scrollToId('resume')}
            >
              <span>Explore my work</span>
              <Icon name="arrowDownRight" />
              <span className="btn-shine" />
            </button>
          </div>

          {stats.length > 0 && (
            <div className="hero__stats">
              {stats.map(s => (
                <Stat key={s.label} {...s} />
              ))}
            </div>
          )}
        </div>

        <div className="hero__stage" ref={stageRef}>
          <div className="hero__halo" aria-hidden="true" />
          <div className="hero__orbit" aria-hidden="true">
            <svg viewBox="0 0 360 360" className="hero__bloom">
              {petals.map(p => (
                <polygon
                  key={p.i}
                  points={p.ring}
                  className={`hero__petal hero__petal--${p.i % 4}`}
                  style={{ '--i': p.i }}
                />
              ))}
            </svg>
          </div>

          <div className="hero__portrait-wrap" ref={portraitRef}>
            <div className="hero__portrait">
              <img
                src={Profile}
                alt={aboutMe.name ? `Portrait of ${aboutMe.name}` : 'Portrait'}
                width="520"
                height="600"
                decoding="async"
                {...{ fetchpriority: 'high' }}
              />
            </div>
          </div>

          <div className="hero__float hero__float--top" aria-hidden="true">
            <Icon name="code" className="hero__float-icon" />
            <span>clean code</span>
          </div>
          <div className="hero__float hero__float--bottom" aria-hidden="true">
            <span className="hero__float-pulse" />
            <span>shipping things</span>
          </div>
        </div>
      </div>

      <button
        className="hero__scroll"
        onClick={() => scrollToId('about')}
        aria-label="Scroll to about section"
      >
        <span className="hero__scroll-mouse">
          <span />
        </span>
        <span className="mono">scroll</span>
      </button>
    </section>
  );
};

export default Hero;
