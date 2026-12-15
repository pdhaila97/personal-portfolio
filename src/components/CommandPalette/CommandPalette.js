import React, { useEffect, useMemo, useState } from 'react';
import Icon from '../../Icons';
import './CommandPalette.css';

const buildActions = ({ onNavigate, onToggleTheme, theme, resumeUrl, aboutMe }) => {
  const copy = text => {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).catch(() => {});
  };
  const email = aboutMe.email;
  const social = [
    aboutMe.githubUrl && { id: 'github', label: 'Open GitHub', run: () => window.open(aboutMe.githubUrl, '_blank', 'noopener') },
    aboutMe.linkedInUrl && { id: 'linkedin', label: 'Open LinkedIn', run: () => window.open(aboutMe.linkedInUrl, '_blank', 'noopener') },
    aboutMe.codechefUrl && { id: 'codechef', label: 'Open CodeChef', run: () => window.open(aboutMe.codechefUrl, '_blank', 'noopener') },
  ].filter(Boolean);

  return [
    { id: 'home', label: 'Go home', icon: 'compass', run: () => onNavigate('home'), group: 'Navigate' },
    { id: 'about', label: 'Jump to About', icon: 'person', run: () => onNavigate('about'), group: 'Navigate' },
    { id: 'resume', label: 'Jump to Résumé', icon: 'journal', run: () => onNavigate('resume'), group: 'Navigate' },
    { id: 'contact', label: 'Jump to Contact', icon: 'mail', run: () => onNavigate('contact'), group: 'Navigate' },
    { id: 'theme', label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`, icon: theme === 'dark' ? 'sun' : 'moon', run: onToggleTheme, group: 'Appearance' },
    resumeUrl && { id: 'cv', label: 'Download / open CV', icon: 'briefcase', run: () => window.open(resumeUrl, '_blank', 'noopener'), group: 'Actions' },
    email && { id: 'copy-email', label: `Copy email — ${email}`, icon: 'mail', run: () => copy(email), group: 'Actions' },
    email && { id: 'mailto', label: 'Email me', icon: 'arrowUpRight', run: () => window.open(`mailto:${email}`), group: 'Actions' },
    ...social.map(s => ({ ...s, icon: s.id, group: 'Links' })),
    { id: 'top', label: 'Back to top', icon: 'arrowUpRight', run: () => window.scrollTo({ top: 0, behavior: 'smooth' }), group: 'Navigate' },
  ].filter(Boolean).filter(a => typeof a.label === 'string');
};

const CommandPalette = ({ open, onClose, onNavigate, onToggleTheme, theme, resumeUrl, aboutMe }) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const actions = useMemo(
    () => buildActions({ onNavigate: id => { onClose(); onNavigate(id); }, onToggleTheme, theme, resumeUrl, aboutMe }),
    [theme, resumeUrl, aboutMe, onNavigate, onToggleTheme, onClose]
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(a => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q));
  }, [actions, query]);

  useEffect(() => setCursor(0), [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor(c => (c + 1) % Math.max(filtered.length, 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor(c => (c - 1 + filtered.length) % Math.max(filtered.length, 1));
      }
      if (e.key === 'Enter' && filtered[cursor]) {
        e.preventDefault();
        filtered[cursor].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, filtered, cursor, onClose]);

  if (!open) return null;

  return (
    <div className="palette" role="dialog" aria-modal="true" aria-label="Command menu">
      <div className="palette__backdrop" onClick={onClose} />
      <div className="palette__window">
        <div className="palette__search">
          <Icon name="command" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Type a command or search…"
            aria-label="Search commands"
            spellCheck="false"
          />
          <kbd>ESC</kbd>
        </div>
        <ul className="palette__list">
          {filtered.length === 0 && <li className="palette__empty">No commands match “{query}”.</li>}
          {filtered.map((a, i) => (
            <li key={a.id}>
              <button
                type="button"
                className={`palette__item ${i === cursor ? 'is-active' : ''}`}
                onMouseEnter={() => setCursor(i)}
                onClick={() => {
                  a.run();
                  onClose();
                }}
              >
                <span className="palette__icon">
                  <Icon name={a.icon} />
                </span>
                <span className="palette__label">{a.label}</span>
                <span className="palette__group">{a.group}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="palette__hint mono">
          <span>↑ ↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
