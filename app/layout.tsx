import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'LOOP — AI Customer Feedback Intelligence',
  description:
    'LOOP uses AI to automatically classify, cluster, and synthesize customer feedback at scale — so your team can focus on building, not reading tickets.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className={`${inter.className} bg-[#0A0A0A] text-[#FAFAFA] antialiased min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
