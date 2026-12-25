'use client';

import { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import ThemeToggle from '@/components/ThemeToggle';
import AccessGuard from '@/components/AccessGuard'; // ✅ AJOUTÉ

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background dark:bg-dark-bg overflow-hidden transition-colors duration-300">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0 relative">
        <Header onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}>
          <ThemeToggle />
        </Header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8 scroll-smooth">
          <AccessGuard>{children}</AccessGuard> {/* ✅ PROTECTION ACTIVE */}
        </main>
      </div>
    </div>
  );
}