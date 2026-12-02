import type { Metadata, Viewport } from 'next';
import {
  Amiri,
  Cairo,
  IBM_Plex_Sans_Arabic,
  Playfair_Display,
} from 'next/font/google';
import { APP_CONFIG } from '@/lib/constants';
import { RomanticBackdrop } from '@/components/ui/RomanticBackdrop';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${APP_CONFIG.appName} | ${APP_CONFIG.appNameEn}`,
  description: APP_CONFIG.tagline,
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#130A10',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${ibmPlexArabic.variable} ${amiri.variable} ${playfair.variable}`}
    >
      <body className="font-body text-cream-100 antialiased selection:bg-roseGold-400/30 selection:text-cream-100">
        <RomanticBackdrop />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
