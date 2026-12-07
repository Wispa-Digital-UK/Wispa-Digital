'use client';

import { useRef, useState } from 'react';
import { useGSAP, batchReveal } from '@/lib/gsap';
import { contactOptions } from '@/lib/content';
import { Arrow } from '../Icons';
import Roll from '../Roll';

const EMAIL = 'hello@wispadigital.com';

/** Project enquiry. There is no form backend yet, so sending opens the visitor's email app with everything filled in. */
export default function ContactForm() {
  const root = useRef<HTMLElement>(null);
  const [needs, setNeeds] = useState<string[]>([]);
  const [timing, setTiming] = useState('');
  const [sent, setSent] = useState(false);
  useGSAP(() => batchReveal(root.current!), { scope: root });

  const toggle = (n: string) => setNeeds((v) => (v.includes(n) ? v.filter((x) => x !== n) : [...v, n]));
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = [
      `Name: ${f.get('name')}`, `Email: ${f.get('email')}`, `Company: ${f.get('company') || '-'}`, `Website: ${f.get('website') || '-'}`,
      `Looking for: ${needs.join(', ') || '-'}`, `Timing: ${timing || '-'}`, '', String(f.get('message') || ''),
    ].join('\n');
    const subject = `Project enquiry${f.get('company') ? ` — ${f.get('company')}` : ''}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section className="sec cform" ref={root} aria-labelledby="cform-h">
      <div className="wrap cform__grid">
        <form className="cform__form" onSubmit={submit} data-reveal>
          <h2 className="cform__h" id="cform-h">Tell us about the project</h2>
          <div className="cform__row">
            <label className="field"><span>Your name</span><input name="name" required autoComplete="name" /></label>
            <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
          </div>
          <div className="cform__row">
            <label className="field"><span>Company</span><input name="company" autoComplete="organization" /></label>
            <label className="field"><span>Website <em>(optional)</em></span><input name="website" inputMode="url" placeholder="yourcompany.com" autoComplete="url" /></label>
          </div>
          <fieldset className="pills">
            <legend>What do you need?</legend>
            {contactOptions.needs.map((n) => (
              <button key={n} type="button" className={needs.includes(n) ? 'on' : ''} aria-pressed={needs.includes(n)} onClick={() => toggle(n)}>{n}</button>
            ))}
          </fieldset>
          <fieldset className="pills" role="radiogroup">
            <legend>When would you like to start?</legend>
            {contactOptions.timing.map((n) => (
              <button key={n} type="button" role="radio" className={timing === n ? 'on' : ''} aria-checked={timing === n} onClick={() => setTiming(n)}>{n}</button>
            ))}
          </fieldset>
          <label className="field"><span>Tell us a little more</span><textarea name="message" rows={5} placeholder="Where you are now, where you want to get to, and anything we should know." /></label>
          <div className="cform__send">
            <button className="btn" type="submit" data-magnetic><Roll text="Send enquiry" /><span className="arrow"><Arrow /></span></button>
            <p>{sent ? 'Your email app should now be open with everything filled in. Hit send and we’ll take it from there.' : 'This opens your email app with everything filled in, ready to send.'}</p>
          </div>
        </form>
        <aside className="cform__side ink" data-reveal>
          <dl>
            <div><dt>New business</dt><dd><a className="link" href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div>
            <div><dt>Base</dt><dd>Islamabad, working worldwide</dd></div>
          </dl>
          <h3>What happens next</h3>
          <ol>
            <li><span>01</span>We read your note properly and come back with questions, not a template.</li>
            <li><span>02</span>A short call to understand the goal, the constraints and the timeline.</li>
            <li><span>03</span>A clear proposal: scope, team, programme and cost.</li>
          </ol>
        </aside>
      </div>
    </section>
  );
}
