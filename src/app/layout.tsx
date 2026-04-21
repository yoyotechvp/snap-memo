import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Suspense } from 'react';

// 动态导入 SessionProvider，只在客户端使用
const ClientProvider = ({ children }: { children: React.ReactNode }) => {
  const { SessionProvider } = require('next-auth/react');
  return (
    <SessionProvider>
      {children}
    </SessionProvider>
  );
};

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Snap Memo',
  description: '本地优先的网页备忘录应用',
  manifest: '/manifest.json',
  themeColor: '#3b82f6',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Snap Memo',
  },
  icons: [
    {
      url: '/icon-192x192.png',
      sizes: '192x192',
      type: 'image/png',
    },
    {
      url: '/icon-512x512.png',
      sizes: '512x512',
      type: 'image/png',
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Snap Memo" />
      </head>
      <body className={inter.className}>
        <Suspense fallback={null}>
          <ClientProvider>
            {children}
          </ClientProvider>
        </Suspense>
        <script dangerouslySetInnerHTML={{
          __html: `
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js')
                  .then(registration => {
                    console.log('ServiceWorker registration successful with scope: ', registration.scope);
                  })
                  .catch(error => {
                    console.log('ServiceWorker registration failed: ', error);
                  });
              });
            }
          `
        }} />
      </body>
    </html>
  );
}