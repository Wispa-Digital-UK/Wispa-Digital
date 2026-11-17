'use client';

import { useEffect, useRef, useState } from 'react';
import { nav } from '@/lib/content';
import { Arrow, Logo } from './Icons';
import Roll from './Roll';

export default function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      const el = ref.current;
      if (!el) return;
      el.classList.toggle('is-scrolled', y > 40);
      el.classList.toggle('is-hidden', y > 400 && y > last && !el.classList.contains('is-open'));
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Mark the link for the section in view */
    const links = Array.from(ref.current?.querySelectorAll<HTMLAnchorElement>('.nav__links a') ?? []);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));
    return () => { window.removeEventListener('scroll', onScroll); io.disconnect(); };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
    const l = window.__lenis;
    if (open) l?.stop(); else l?.start();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <header className={`nav${open ? ' is-open' : ''}`} ref={ref}>
      <div className="wrap nav__in">
        <a className="nav__brand" href="#top" aria-label="Wispa Digital, home"><Logo /></a>
        <nav className="nav__links" aria-label="Primary">
          {nav.map((n) => (
            <a key={n.href} href={n.href}><Roll text={n.label} /></a>
          ))}
        </nav>
        <a className="btn btn--sm nav__cta" href="#contact" data-magnetic><Roll text="Start a project" /><span className="arrow"><Arrow /></span></a>
        <button className="nav__burger" type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
          <i /><i />
        </button>
      </div>
      <div className="menu" id="menu" aria-hidden={!open}>
        <nav className="wrap menu__in" aria-label="Mobile">
          {nav.map((n, i) => (
            <a key={n.href} href={n.href} style={{ transitionDelay: open ? `${0.08 + i * 0.05}s` : '0s' }} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
              <small>0{i + 1}</small>{n.label}
            </a>
          ))}
          <a className="btn" href="#contact" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}><Roll text="Start a project" /><span className="arrow"><Arrow /></span></a>
        </nav>
      </div>
    </header>
  );
}
