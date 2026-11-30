import type { Metadata } from 'next';
import './globals.css';
import { GenealogyProvider } from '@/lib/store';
import { AppHeader } from '@/components/layout/AppHeader';

export const metadata: Metadata = {
  title: 'Gia Phả Việt Nam — Cây Gia Phả Tương Tác',
  description:
    'Website quản lý gia phả truyền thống Việt Nam, hiển thị mô hình cây tương tác, hỗ trợ Offline-first và đồng bộ Cloud.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="flex h-screen flex-col overflow-hidden antialiased">
        <GenealogyProvider>
          <AppHeader />
          <main className="flex-1 overflow-hidden">{children}</main>
        </GenealogyProvider>
      </body>
    </html>
  );
}
