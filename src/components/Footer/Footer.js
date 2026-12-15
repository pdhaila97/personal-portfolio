import React, { useEffect, useState } from 'react';
import Icon from '../../Icons';
import './Footer.css';

const MAGNET_LINKS = [
  { key: 'GitHub', icon: 'github', get: a => a.githubUrl, handle: a => (a.githubUrl ? a.githubUrl.split('/').filter(Boolean).pop() : '') },
  { key: 'LinkedIn', icon: 'linkedin', get: a => a.linkedInUrl, handle: a => (a.linkedInUrl ? a.linkedInUrl.split('/').filter(Boolean).pop() : '') },
  { key: 'CodeChef', icon: 'code', get: a => a.codechefUrl, handle: a => (a.codechefUrl ? a.codechefUrl.split('/').filter(Boolean).pop() : '') },
  { key: 'Email', icon: 'mail', get: a => (a.email ? `mailto:${a.email}` : null), handle: a => a.email },
];

/** A click anywhere on the big wordmark instantly scrolls back to the very top. */
const BackToTop = () => {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      className="footer__wordmark"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
    >
      <span className="footer__wordmark-text gradient-text">Prakhar Singh Dhaila</span>
      <span className={`footer__to-top ${hovered ? 'is-on' : ''}`}>
        back to top <Icon name="arrowUpRight" />
      </span>
    </button>
  );
};

const Footer = ({ aboutMe = {} }) => {
  const [time, setTime] = useState('');
  const year = new Date().getFullYear();
  const name = aboutMe.name || 'Prakhar Singh Dhaila';

  useEffect(() => {
    const tick = () => {
      setTime(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <BackToTop />
          <div className="footer__meta">
            <span>
              <span className="footer__pulse" /> Available for work
            </span>
            <span className="mono">
              <Icon name="compass" size="0.9em" /> {aboutMe.address || 'India'} · {time} IST
            </span>
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__small">
            © {year} {name}. Designed &amp; built with care
            <span className="footer__heart" aria-hidden="true"> ♥ </span>
          </p>
          <ul className="footer__socials">
            {MAGNET_LINKS.filter(l => l.get(aboutMe)).map(l => (
              <li key={l.key}>
                <a href={l.get(aboutMe)} target="_blank" rel="noopener noreferrer" aria-label={l.key}>
                  <Icon name={l.icon} />
                  <span>{l.handle(aboutMe)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
