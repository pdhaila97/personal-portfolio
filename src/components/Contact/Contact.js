import React, { useState } from 'react';
import Icon from '../../Icons';
import { useReveal } from '../../lib/hooks';
import './Contact.css';

const Contact = ({ aboutMe = {}, resumeUrl }) => {
  const ref = useReveal();
  const [copied, setCopied] = useState(false);
  const email = aboutMe.email;

  const copyEmail = async () => {
    if (!email) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      /* user can still click the mailto link */
    }
  };

  const channels = [
    email && { key: 'Email', value: email, href: `mailto:${email}`, icon: 'mail', copyable: true },
    aboutMe.linkedInUrl && { key: 'LinkedIn', value: 'in/prakharsinghdhaila', href: aboutMe.linkedInUrl, icon: 'linkedin' },
    aboutMe.githubUrl && { key: 'GitHub', value: 'github.com/pdhaila97', href: aboutMe.githubUrl, icon: 'github' },
    aboutMe.codechefUrl && { key: 'CodeChef', value: 'codechef.com', href: aboutMe.codechefUrl, icon: 'code' },
  ].filter(Boolean);

  return (
    <section className="section contact" id="contact" ref={ref}>
      <div className="container">
        <div className="contact__panel" data-reveal="scale">
          <div className="contact__glow" aria-hidden="true" />
          <div className="contact__pin">
            <Icon name="mail" size="1.15em" />
            Let&apos;s connect
          </div>

          <h2 className="section-title contact__title" data-reveal>
            Got an idea? <br />
            <span className="gradient-text">Let&apos;s build it together.</span>
          </h2>
          <p className="section-lead contact__lead" data-reveal>
            I&apos;m always happy to talk shop — new roles, collaborations, or a quick second opinion
            on your next big thing.
          </p>

          <div className="contact__actions" data-reveal>
            {email ? (
              <a className="btn btn-primary" href={`mailto:${email}`} data-magnetic="0.25" data-cursor-label="write">
                <Icon name="mail" />
                <span>Say hello</span>
                <span className="btn-shine" />
              </a>
            ) : (
              <a className="btn btn-primary" href={aboutMe.linkedInUrl || '#contact'} data-magnetic="0.25">
                <Icon name="linkedin" />
                <span>Say hello</span>
                <span className="btn-shine" />
              </a>
            )}
            {email && (
              <button type="button" className="btn btn-ghost" onClick={copyEmail} data-magnetic="0.16">
                <Icon name={copied ? 'award' : 'code'} />
                <span>{copied ? 'Copied!' : 'Copy email'}</span>
              </button>
            )}
            {resumeUrl && (
              <a
                className="btn btn-ghost"
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic="0.16"
              >
                <Icon name="download" />
                <span>Résumé</span>
              </a>
            )}
          </div>

          {email && (
            <button
              type="button"
              className="contact__email mono"
              onClick={copyEmail}
              aria-label={`Copy email address ${email}`}
            >
              <span className="contact__email-text">{email}</span>
              <span className={`contact__email-state ${copied ? 'is-copied' : ''}`}>
                {copied ? 'copied to clipboard' : 'click to copy'}
              </span>
            </button>
          )}

          {channels.length > 0 && (
            <ul className="contact__channels" data-reveal>
              {channels
                .filter(c => !c.copyable)
                .map((c, i) => (
                  <li key={c.key} style={{ '--i': i }}>
                    <a
                      className="contact__channel"
                      href={c.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="view"
                    >
                      <Icon name={c.icon} />
                      <span className="contact__channel-key">{c.key}</span>
                      <Icon name="arrowUpRight" className="contact__channel-arrow" />
                    </a>
                  </li>
                ))}
            </ul>
          )}

          <span className="contact__kbd mono" aria-hidden="true">
            press <kbd>E</kbd> anywhere for email · <kbd>⌘K</kbd> command menu
          </span>
        </div>
      </div>
    </section>
  );
};

export default Contact;
