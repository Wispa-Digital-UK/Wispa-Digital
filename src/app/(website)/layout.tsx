import type { Metadata, Viewport } from 'next';
import { Manrope, DM_Sans } from 'next/font/google';
import './globals.css';
import './sections.css';
import SmoothScroll from '@/components/SmoothScroll';
import Cursor from '@/components/Cursor';
import Nav from '@/components/Nav';
import Footer from '@/components/sections/Footer';
import RouteSync from '@/components/RouteSync';
import './pages.css';

const display = Manrope({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--font-display', display: 'swap' });
const body = DM_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Wispa Digital — Strategy, design, technology and AI', template: '%s — Wispa Digital' },
  description: 'Wispa Digital unites strategy, brand, digital products, engineering, growth and applied AI into one senior team.',
};

export const viewport: Viewport = {
  themeColor: '#04070c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-theme="ink" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SmoothScroll />
        <Cursor />
        <Nav />
        {children}
        <Footer />
        <RouteSync />
      </body>
    </html>
  );
}
