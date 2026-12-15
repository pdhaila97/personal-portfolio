import React, { useEffect, useRef, useState } from 'react';
import Icon from '../../Icons';
import { isFinePointer } from '../../lib/hooks';
import './Navbar.css';

const LINKS = [
  { id: 'home', label: 'Home', icon: 'compass' },
  { id: 'about', label: 'About', icon: 'person' },
  { id: 'resume', label: 'Resume', icon: 'journal' },
  { id: 'contact', label: 'Contact', icon: 'mail' },
];

/**
 * Floating "dock": morphs into a tiny pill once the hero scrolls away.
 * A shared indicator glides between links, dock-style magnification on hover.
 */
const Navbar = ({ active, onNavigate, theme, onToggleTheme, onOpenPalette }) => {
  const [compact, setCompact] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });
  const listRef = useRef(null);
  const linksRef = useRef({});

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        setCompact(window.scrollY > 120);
        raf = 0;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const moveTo = el => {
      if (!el || !listRef.current) return;
      const parent = listRef.current.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setIndicator({ left: r.left - parent.left, width: r.width, visible: true });
    };
    moveTo(linksRef.current[active]);
    const onResize = () => moveTo(linksRef.current[active]);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [active, compact]);

  // Dock magnification: neighbours grow based on cursor distance.
  const onListMove = e => {
    if (!isFinePointer()) return;
    Object.values(linksRef.current).forEach(el => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const scale = Math.max(1, 1.12 - d / 900);
      el.style.setProperty('--dock-scale', scale.toFixed(3));
    });
  };
  const onListLeave = () => {
    Object.values(linksRef.current).forEach(el => {
      if (el) el.style.setProperty('--dock-scale', 1);
    });
  };

  return (
    <header className={`nav ${compact ? 'is-compact' : ''}`}>
      <div className="nav__inner">
        <button
          className="nav__brand"
          onClick={() => onNavigate('home')}
          aria-label="Back to top"
          data-magnetic="0.2"
        >
          <span className="nav__brand-full" aria-hidden="true">&lt;/&gt;</span>
          <span className="nav__brand-short" aria-hidden="true">PSD</span>
          <span className="nav__brand-name">Prakhar</span>
        </button>

        <nav className="nav__links" aria-label="Primary">
          <ul ref={listRef} onPointerMove={onListMove} onPointerLeave={onListLeave}>
            <span
              className="nav__indicator"
              style={{
                transform: `translate3d(${indicator.left}px, 0, 0)`,
                width: indicator.width,
                opacity: indicator.visible ? 1 : 0,
              }}
              aria-hidden="true"
            />
            {LINKS.map(link => (
              <li key={link.id}>
                <a
                  ref={el => {
                    linksRef.current[link.id] = el;
                  }}
                  href={`#${link.id}`}
                  className={`nav__link ${active === link.id ? 'is-active' : ''}`}
                  aria-current={active === link.id ? 'page' : undefined}
                  onClick={e => {
                    e.preventDefault();
                    onNavigate(link.id);
                  }}
                >
                  <Icon name={link.icon} className="nav__link-icon" />
                  <span>{link.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav__actions">
          <button
            className="nav__icon-btn nav__palette touchless"
            onClick={onOpenPalette}
            aria-label="Open command menu"
            title="Command menu"
          >
            <Icon name="command" size="0.95em" />
            <kbd>⌘K</kbd>
          </button>
          <button
            className="nav__icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title="Toggle theme"
            aria-pressed={theme === 'light'}
          >
            <span className="nav__theme-swap" key={theme}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </span>
          </button>
          <button
              type="button"
              className="nav__cta btn btn-primary"
              data-magnetic="0.15"
              onClick={() => onNavigate('contact')}
            >
              <span>Let&apos;s talk</span>
              <Icon name="arrowUpRight" size="0.8em" />
            </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
