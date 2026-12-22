import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'CareerForge CRM',
  description: 'Enterprise-grade CV Builder and Career Management CRM platform with decoupled Next.js frontend and Express/PostgreSQL/Prisma backend.',
  openGraph: {
    title: 'CareerForge CRM',
    description: 'Enterprise-grade CV Builder and Career Management CRM platform with decoupled Next.js frontend and Express/PostgreSQL/Prisma backend.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CareerForge CRM',
    description: 'Enterprise-grade CV Builder and Career Management CRM platform with decoupled Next.js frontend and Express/PostgreSQL/Prisma backend.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
