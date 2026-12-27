import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ToastProvider } from '@/components/Toast';
import { DataProvider } from '@/components/DataProvider';

export const metadata: Metadata = {
  title: 'Balance - บันทึกรายรับรายจ่าย',
  description: 'แอปรายรับรายจ่าย อ่านสลิปธนาคารไทย แยกบัญชี วิเคราะห์ Dashboard และ Export Excel',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Balance',
  },
  icons: {
    icon: '/icons/icon-192.svg',
    apple: '/icons/icon-192.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#10b981',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          <ToastProvider>
            <DataProvider>{children}</DataProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
