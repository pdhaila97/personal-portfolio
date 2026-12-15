import React, { useEffect, useState, useCallback } from 'react';
import Background from './components/Chrome/Background';
import ScrollProgress from './components/Chrome/ScrollProgress';
import Interactions from './components/Chrome/Interactions';
import Navbar from './components/Nav/Navbar';
import Hero from './components/Hero/Hero';
import About from './components/About/About';
import Resume from './components/Resume/Resume';
import Contact from './components/Contact/Contact';
import Footer from './components/Footer/Footer';
import CommandPalette from './components/CommandPalette/CommandPalette';
import { fetchConfig } from './lib/config';
import { getPreferredTheme, applyTheme, saveTheme } from './lib/theme';
import { useActiveSection, scrollToId } from './lib/hooks';
import './App.css';

const SECTION_IDS = ['home', 'about', 'resume', 'contact'];

function App() {
  const [config, setConfig] = useState(null);
  const [theme, setTheme] = useState(getPreferredTheme());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const active = useActiveSection(SECTION_IDS);

  useEffect(() => {
    let alive = true;
    fetchConfig().then(data => {
      if (alive) setConfig(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(current => {
      const next = current === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      return next;
    });
  }, []);

  const navigate = useCallback(id => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollToId(id);
  }, []);

  const jumpTo = useCallback(id => () => navigate(id), [navigate]);

  // Global shortcuts: ⌘K / Ctrl+K palette, T theme, E email, ? help, G/G+digit jumps.
  useEffect(() => {
    const onKey = e => {
      const tag = (e.target && e.target.tagName) || '';
      const typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(o => !o);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 't') toggleTheme();
      if (key === 'e' && config && config.aboutMe.email) window.location.href = `mailto:${config.aboutMe.email}`;
      if (key === 'p') jumpTo('resume')();
      if (key === 'h') jumpTo('home')();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toggleTheme, config, jumpTo]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Background />
      <ScrollProgress />
      <Interactions />

      <Navbar
        active={active}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenPalette={() => setPaletteOpen(true)}
        resumeUrl={config ? config.resumeUrl : null}
      />

      <main id="main" className="site-main">
        {!config ? (
          <div className="boot" aria-busy="true" aria-live="polite">
            <span className="boot__mark">&lt;/&gt;</span>
            <span className="mono">loading portfolio…</span>
          </div>
        ) : (
          <>
            <Hero config={config} onNavigate={navigate} />
            <About aboutMe={config.aboutMe} resumeUrl={config.resumeUrl} />
            <Resume
              experience={config.experience}
              education={config.education}
              projects={config.projects}
              skills={config.skills}
              achievements={config.achievements}
            />
            <Contact aboutMe={config.aboutMe} resumeUrl={config.resumeUrl} />
            <Footer aboutMe={config.aboutMe} />
          </>
        )}
      </main>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        theme={theme}
        resumeUrl={config && config.resumeUrl}
        aboutMe={(config && config.aboutMe) || {}}
      />
    </>
  );
}

export default App;
