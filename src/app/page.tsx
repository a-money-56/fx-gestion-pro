'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      router.push('/dashboard');
    } else {
      router.push('/auth');
    }
  }, [user, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-pole-dark">
      <div className="text-white text-center">
        <div className="text-4xl font-bold mb-4">f(x)</div>
        <p>Chargement...</p>
      </div>
    </div>
  );
}