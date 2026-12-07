'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { nav } from '@/lib/content';
import { Arrow, Logo } from './Icons';
import Roll from './Roll';

export default function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const on = (href: string) => pathname === href || pathname.startsWith(href + '/');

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
    return () => window.removeEventListener('scroll', onScroll);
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
        <Link className="nav__brand" href="/" aria-label="Wispa Digital, home"><Logo /></Link>
        <nav className="nav__links" aria-label="Primary">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={on(n.href) ? 'is-active' : undefined} aria-current={on(n.href) ? 'page' : undefined}><Roll text={n.label} /></Link>
          ))}
        </nav>
        <Link className="btn btn--sm nav__cta" href="/contact" data-magnetic><Roll text="Start a project" /><span className="arrow"><Arrow /></span></Link>
        <button className="nav__burger" type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
          <i /><i />
        </button>
      </div>
      <div className="menu" id="menu" aria-hidden={!open}>
        <nav className="wrap menu__in" aria-label="Mobile">
          {nav.map((n, i) => (
            <Link key={n.href} href={n.href} style={{ transitionDelay: open ? `${0.08 + i * 0.05}s` : '0s' }} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
              <small>0{i + 1}</small>{n.label}
            </Link>
          ))}
          <Link className="btn" href="/contact" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}><Roll text="Start a project" /><span className="arrow"><Arrow /></span></Link>
        </nav>
      </div>
    </header>
  );
}
