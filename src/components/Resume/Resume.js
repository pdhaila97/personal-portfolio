import React, { useEffect, useState, Suspense, lazy } from 'react';
import Icon from '../../Icons';
import { useReveal, scrollToId } from '../../lib/hooks';
import { prettyDate } from '../../lib/config';
import './Resume.css';

const Skills = lazy(() => import('./Skills'));

const GROUPS = [
  { id: 'workExperience', label: 'Experience', icon: 'briefcase' },
  { id: 'education', label: 'Education', icon: 'journal' },
  { id: 'majorProjects', label: 'Projects', icon: 'code' },
  { id: 'skills', label: 'Skills', icon: 'gem' },
  { id: 'achievements', label: 'Achievements', icon: 'trophy' },
];

/** Sticky nav with a scroll-spy — lights up whichever block is in view. */
const useScrollSpy = ids => {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      const navOffset = 140;
      let current = ids[0];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= navOffset) current = id;
      });
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  return active;
};

const BlockHead = ({ icon, label, title, count }) => (
  <header className="resume-block__head" data-reveal>
    <span className="eyebrow">
      <Icon name={icon} /> {label}
    </span>
    <h2 className="section-title">
      {title} {count ? <sup className="resume-block__count">{String(count).padStart(2, '0')}</sup> : null}
    </h2>
  </header>
);

const Experience = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <div id="workExperience" className="resume-block">
      <BlockHead icon="briefcase" label="Career" title="Where I've worked" count={items.length} />
      <ol className="timeline">
        {items.map((ex, i) => (
          <li key={`${ex.company}-${ex.date}-${i}`} className="timeline__item" data-reveal>
            <span className="timeline__node" aria-hidden="true" />
            <article className="card timeline__card spot">
              <div className="card__meta">
                <span className="card__date mono">{prettyDate(ex.date)}</span>
                {ex.company && (
                  <span className="card__pill">
                    <Icon name="briefcase" size="0.8em" /> {ex.company}
                  </span>
                )}
              </div>
              {ex.title && <h3 className="card__title">{ex.title}</h3>}
              {ex.about && <p className="card__text">{ex.about}</p>}
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
};

const Education = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <div id="education" className="resume-block">
      <BlockHead icon="journal" label="Academics" title="Education" count={items.length} />
      <ol className="timeline">
        {items.map((edu, i) => (
          <li key={`${edu.school}-${edu.date}-${i}`} className="timeline__item" data-reveal>
            <span className="timeline__node" aria-hidden="true" />
            <article className="card timeline__card spot">
              <div className="card__meta">
                <span className="card__date mono">{prettyDate(edu.date)}</span>
                {edu.school && (
                  <span className="card__pill">
                    <Icon name="journal" size="0.8em" /> {edu.school}
                  </span>
                )}
              </div>
              {edu.degree && <h3 className="card__title">{edu.degree}</h3>}
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
};

const Projects = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <div id="majorProjects" className="resume-block">
      <BlockHead icon="code" label="Portfolio" title="Selected projects" count={items.length} />
      <div className="projects">
        {items.map((pro, i) => {
          const url = pro.url || pro.link;
          const Wrapper = url ? 'a' : 'div';
          return (
            <Wrapper
              key={`${pro.title}-${i}`}
              className="project-card spot"
              {...(url ? { href: url, target: '_blank', rel: 'noopener noreferrer', 'data-cursor': 'view' } : {})}
              data-reveal
            >
              <div className="project-card__top">
                <span className="project-card__glyph">
                  <Icon name={pro.glyph || 'code'} size="1.15em" />
                </span>
                <span className="project-card__date mono">{prettyDate(pro.date)}</span>
              </div>
              <h3 className="project-card__title">{pro.title}</h3>
              {pro.about && <p className="project-card__text">{pro.about}</p>}
              {pro.tags && pro.tags.length > 0 && (
                <div className="project-card__tags">
                  {pro.tags.slice(0, 4).map(t => (
                    <span key={t} className="chip">{t}</span>
                  ))}
                </div>
              )}
              <span className="project-card__arrow">
                <Icon name="arrowUpRight" />
              </span>
            </Wrapper>
          );
        })}
      </div>
    </div>
  );
};

const Achievements = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <div id="achievements" className="resume-block">
      <BlockHead icon="trophy" label="Milestones" title="Achievements" count={items.length} />
      <ul className="awards">
        {items.map((ach, i) => (
          <li key={`${ach.date}-${i}`} className="award" data-reveal style={{ '--reveal-delay': `${i * 70}ms` }}>
            <span className="award__icon">
              <Icon name="trophy" />
            </span>
            <p className="award__text">{ach.about}</p>
            {ach.date && <span className="award__date mono">{prettyDate(ach.date)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

const Resume = ({ experience = [], education = [], projects = [], skills = [], achievements = [] }) => {
  const present = GROUPS.filter(g => {
    if (g.id === 'workExperience') return experience.length > 0;
    if (g.id === 'education') return education.length > 0;
    if (g.id === 'majorProjects') return projects.length > 0;
    if (g.id === 'skills') return skills.length > 0;
    return achievements.length > 0;
  });
  const ids = present.map(p => p.id);
  const active = useScrollSpy(ids.length ? ids : ['workExperience']);
  const ref = useReveal([projects.length, experience.length, education.length, achievements.length]);

  if (!present.length) return null;

  return (
    <section className="section resume" id="resume" ref={ref}>
      <div className="container">
        <div className="section-head" data-reveal>
          <span className="eyebrow">02 — Résumé</span>
          <h2 className="section-title">
            The story <span className="gradient-text">so far</span>.
          </h2>
        </div>

        <div className="resume__layout">
          <aside className="resume__rail" aria-label="Résumé sections">
            <nav className="rail">
              <ol>
                {present.map(group => (
                  <li key={group.id}>
                    <a
                      href={`#${group.id}`}
                      className={`rail__link ${active === group.id ? 'is-active' : ''}`}
                      onClick={e => {
                        e.preventDefault();
                        scrollToId(group.id);
                      }}
                    >
                      <span className="rail__dot" aria-hidden="true" />
                      <Icon name={group.icon} className="rail__icon" />
                      <span className="rail__label">{group.label}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <div className="resume__content">
            <Experience items={experience} />
            <Education items={education} />
            <Projects items={projects} />
            <Suspense fallback={null}>
              <Skills skills={skills} />
            </Suspense>
            <Achievements items={achievements} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Resume;
