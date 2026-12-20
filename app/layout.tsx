import type { Metadata } from 'next';
import './globals.css';
import { GeistSans } from 'geist/font/sans';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'LeadFlow — CRM for sales teams',
  description:
    'LeadFlow brings leads, pipeline, follow-ups, automation and reporting into one workspace so sales teams stop working out of spreadsheets and WhatsApp chats.',
  applicationName: 'LeadFlow',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Alexandria:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-canvas font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
