'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, ScrambleTextPlugin, useGSAP);
  gsap.defaults({ ease: 'expo.out', duration: 1.1 });
}

export const EASE = 'expo.out';
export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Line-by-line masked rise for headings, each line pivoting slightly as it lands. */
export function splitReveal(el: Element | null, opts: { delay?: number; start?: string; immediate?: boolean } = {}) {
  if (!el) return;
  if (reducedMotion()) return;
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 115,
        rotate: 2.5,
        transformOrigin: '0% 100%',
        duration: 1.45,
        stagger: 0.1,
        delay: opts.delay ?? 0,
        scrollTrigger: opts.immediate ? undefined : { trigger: el, start: opts.start ?? 'top 86%', once: true, toggleActions: 'play play none none' },
      });
    },
  });
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** Resolve a label's letters out of a brief scramble. */
export function scramble(el: HTMLElement, delay = 0) {
  if (reducedMotion()) return;
  const text = el.dataset.text || el.textContent || '';
  el.dataset.text = text;
  el.textContent = '';
  gsap.to(el, {
    duration: Math.min(1.6, 0.5 + text.length * 0.025), delay, ease: 'none',
    scrambleText: { text, chars: GLYPHS, speed: 0.6, revealDelay: 0.2 },
  });
}

/** Fade-and-rise for any [data-reveal] inside a scope, batched so siblings stagger.
    Section labels inside a batch resolve with a scramble. */
export function batchReveal(scope: Element | null) {
  if (!scope || reducedMotion()) return;
  const els = scope.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!els.length) return;
  gsap.set(els, { autoAlpha: 0, y: 40 });
  const show = (batch: Element[]) => {
    gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.35, stagger: 0.09, overwrite: true });
    batch.forEach((b, i) => b.querySelectorAll<HTMLElement>('[data-scramble]').forEach((t) => scramble(t, 0.1 + i * 0.09)));
  };
  /* onLeave too, so a jump straight past the section (an anchor link, a reload mid-page) still reveals it. */
  ScrollTrigger.batch(els, { start: 'top 90%', once: true, onEnter: show, onLeave: show });
}

export { gsap, ScrollTrigger, SplitText, useGSAP };
