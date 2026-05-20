'use client';

import Link from 'next/link';
import type { ResidentialComplex } from '@/shared/libs/api';

interface ComplexDetailHeaderProps {
  complex: ResidentialComplex;
  complexesLabel: string;
  viewCountFormatted: string;
}

export function ComplexDetailHeader({
  complex,
  complexesLabel,
  viewCountFormatted,
}: ComplexDetailHeaderProps) {
  const name = complex.nameAz || complex.name;

  return (
    <>
      <nav className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Link href="/complexes" className="hover:text-primary-600">
            {complexesLabel}
          </Link>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <span className="text-gray-900 font-medium">{name}</span>
        </div>
      </nav>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-4xl font-bold text-gray-900">{name}</h1>
        <div className="flex items-center gap-2 text-gray-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
            />
          </svg>
          <span className="font-medium">{viewCountFormatted}</span>
        </div>
      </div>
    </>
  );
}
