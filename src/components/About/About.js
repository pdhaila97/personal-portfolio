import React from 'react';
import Icon from '../../Icons';
import { useReveal } from '../../lib/hooks';
import './About.css';

const About = ({ aboutMe = {} }) => {
  const ref = useReveal();

  const facts = [
    aboutMe.dob && { icon: 'gem', label: 'Born', value: aboutMe.dob },
    aboutMe.address && { icon: 'compass', label: 'Based in', value: aboutMe.address },
    aboutMe.email && { icon: 'mail', label: 'Email', value: aboutMe.email, href: `mailto:${aboutMe.email}` },
  ].filter(Boolean);

  return (
    <section className="section about" id="about" ref={ref}>
      <div className="container">
        <div className="section-head" data-reveal>
          <span className="eyebrow">01 — About me</span>
          <h2 className="section-title">
            A developer who cares about <span className="gradient-text">the details</span>.
          </h2>
        </div>

        <div className="about__grid">
          <figure className="about__mosaic" data-reveal="left">
            <div className="about__tile about__tile--a">
              <span className="about__tile-label mono">const</span>
              <span className="about__tile-code">
                me<span className="about__eq">=</span>&#123;
              </span>
            </div>
            <div className="about__tile about__tile--b">
              <span className="mono">craft</span>
              <strong>
                <span className="about__eq">:</span> 100%
              </strong>
            </div>
            <div className="about__tile about__tile--c">
              <Icon name="code" size="1.6em" />
              <span className="mono">ship.it()</span>
            </div>
            <div className="about__tile about__tile--d">
              <span className="about__tile-label mono">shipping</span>
              <span className="about__mosaic-sig gradient-text">&#8594; users</span>
            </div>
          </figure>

          <div className="about__body">
            <p className="about__text" data-reveal>
              {aboutMe.about ||
                'I build fast, thoughtful software — from the database schema to the last pixel.'}
            </p>

            {facts.length > 0 && (
              <ul className="about__facts">
                {facts.map((f, i) => (
                  <li key={f.label} className="about__fact" data-reveal style={{ '--reveal-delay': `${i * 90}ms` }}>
                    <span className="about__fact-icon">
                      <Icon name={f.icon} />
                    </span>
                    <span className="about__fact-label">{f.label}</span>
                    {f.href ? (
                      <a className="about__fact-value is-link" href={f.href}>
                        {f.value}
                      </a>
                    ) : (
                      <span className="about__fact-value">{f.value}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {aboutMe.email && (
              <a
                className="btn btn-primary about__cta"
                href={`mailto:${aboutMe.email}`}
                data-magnetic="0.2"
                data-reveal
              >
                <Icon name="mail" />
                <span>Say hello</span>
                <span className="btn-shine" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
