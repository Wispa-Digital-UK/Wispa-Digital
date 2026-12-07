'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP, reducedMotion } from '@/lib/gsap';
import { nav } from '@/lib/content';
import Link from 'next/link';
import { Logo } from '../Icons';

export default function Footer() {
  const [time, setTime] = useState('');
  const root = useRef<HTMLElement>(null);
  /* The wordmark's letters rise into place as the page ends. */
  useGSAP(() => {
    if (reducedMotion()) return;
    // The rise is a CSS variable, not a transform: when ScrollTrigger re-measures after navigation, GSAP
    // re-reads transforms from the matrix and would bake the half-risen offset in as pixels.
    gsap.fromTo('.footer__mark span', { '--rise': 70, opacity: 0 }, {
      '--rise': 0, opacity: 1, ease: 'none', stagger: 0.08,
      // lives in the layout, so it is created before each page's pins: measure it after them
      scrollTrigger: { trigger: '.footer__mark', start: 'top bottom', end: 'bottom bottom+=90', scrub: 0.6, refreshPriority: -1 },
    });
  }, { scope: root });
  useEffect(() => {
    const f = () => setTime(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()));
    f();
    const t = setInterval(f, 20000);
    return () => clearInterval(t);
  }, []);

  return (
    <footer className="feature footer" ref={root}>
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Logo />
          <p>Strategy, design, technology and AI, connected.</p>
        </div>
        <nav className="footer__col" aria-label="Footer">
          <span>Explore</span>
          {nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
        </nav>
        <div className="footer__col">
          <span>Contact</span>
          <a href="mailto:hello@wispadigital.com">hello@wispadigital.com</a>
          <Link href="/contact">Start a project</Link>
        </div>
        <div className="footer__col">
          <span>Local time</span>
          <b className="footer__time">{time || '--:--'} PKT</b>
          <small>© 2026 Wispa Digital</small>
        </div>
      </div>
      <div className="footer__mark" aria-hidden="true">{Array.from('WiSPA').map((c, i) => <span key={i}>{c}</span>)}</div>
    </footer>
  );
}
