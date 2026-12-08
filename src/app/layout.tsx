import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SENZY — Anime Pixel Legends',
  description: 'ดูทุกจอที่รันด้วยคีย์ SENZY ของคุณ',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600&family=Silkscreen&display=swap"
        />
      </head>
      <body className="font-sans antialiased selection:bg-gem/30">{children}</body>
    </html>
  );
}
