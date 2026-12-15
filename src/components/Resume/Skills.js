import React, { useEffect, useRef } from 'react';
import Icon from '../../Icons';
import { observeReveals } from '../../lib/hooks';
import './Skills.css';

/** "React.js" → "RE" token, so the cards feel bespoke without extra assets. */
const token = name =>
  String(name)
    .replace(/[^a-zA-Z0-9+#]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const SkillCard = ({ name, index }) => {
  const ref = useRef(null);
  const onMove = e => {
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    const rx = ((y - r.height / 2) / r.height) * -8;
    const ry = ((x - r.width / 2) / r.width) * 10;
    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
  };
  const onLeave = () => {
    const el = ref.current;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <li
      ref={ref}
      className="skill-card"
      data-reveal="scale"
      style={{ '--reveal-delay': `${Math.min(index, 8) * 60}ms` }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <span className="skill-card__token">{token(name)}</span>
      <span className="skill-card__name">{name}</span>
      <span className="skill-card__index mono">{String(index + 1).padStart(2, '0')}</span>
    </li>
  );
};

const Skills = ({ skills = [] }) => {
  const ref = useRef(null);
  // This block is code-split, so it mounts *after* the parent's observer ran.
  useEffect(() => {
    observeReveals(ref.current);
  }, [skills.length]);
  if (!skills.length) return null;
  return (
    <div id="skills" className="resume-block" ref={ref}>
      <header className="resume-block__head" data-reveal>
        <span className="eyebrow">
          <Icon name="code" /> Toolkit
        </span>
        <h2 className="section-title">Skills &amp; tools</h2>
      </header>
      <ul className="skills__grid">
        {skills.map((skill, i) => (
          <SkillCard key={skill} name={skill} index={i} />
        ))}
      </ul>
    </div>
  );
};

export default Skills;
