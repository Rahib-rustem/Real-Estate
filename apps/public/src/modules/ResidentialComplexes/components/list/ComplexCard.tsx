'use client';

import Link from 'next/link';
import Image from 'next/image';
import type { ResidentialComplex } from '@/shared/libs/api';

interface ComplexCardProps {
  complex: ResidentialComplex;
  priceText: string;
}

export function ComplexCard({ complex, priceText }: ComplexCardProps) {
  return (
          <Link
            key={complex.id}
            href={`/complexes/${complex.id}`}
            className="bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-shadow overflow-hidden"
          >
            {/* Cover Image */}
            <div className="relative w-full bg-gray-100" style={{ aspectRatio: '460/345' }}>
              {complex.coverImageUrl ? (
                <Image
                  src={complex.coverImageUrl}
                  alt={complex.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />
              ) : (
                <div className="flex items-center justify-center h-full bg-gradient-to-br from-blue-500 to-blue-600">
                  <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                    />
                  </svg>
                </div>
              )}
            </div>
    
            {/* Content */}
            <div className="p-4">
              {/* Price */}
              <div className="text-xl font-bold text-gray-900 mb-2">
                {priceText}
              </div>
    
              {/* Name */}
              <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
                {complex.nameAz || complex.name}
              </h3>
    
              {/* Developer/Project */}
              {complex.developerName && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span className="line-clamp-1">{complex.developerName}</span>
                </div>
              )}
    
              {/* Location */}
              {complex.address && (
                <div className="flex items-start gap-2 text-sm text-gray-600 mb-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="line-clamp-2">
                    {complex.city && `${complex.city}, `}
                    {complex.district && `${complex.district}, `}
                    {complex.address}
                  </span>
                </div>
              )}
    
              {/* Completion Date */}
              {complex.completionYear && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  <span className="font-medium">{complex.completionYear}</span>
                </div>
              )}
            </div>
          </Link>
  );
}
