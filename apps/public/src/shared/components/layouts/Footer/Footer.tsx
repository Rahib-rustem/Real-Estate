'use client';

import Link from 'next/link';
import { FooterContactInfo } from './FooterContactInfo';
import { FooterCompanyInfo } from './FooterCompanyInfo';
import { FooterQuickLinks } from './FooterQuickLinks';
import { FooterLocations } from './FooterLocations';
import { FooterSupport } from './FooterSupport';
import { FooterBottom } from './FooterBottom';
import { FooterStructuredData } from './FooterStructuredData';

export function Footer() {
  return (
    <footer className="relative bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 text-white mt-auto overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500 rounded-full blur-3xl"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Structured Data */}
        <FooterStructuredData />

        {/* Main Footer Content */}
        <div className="pt-12 pb-8">
          {/* Contact Information Section */}
          <FooterContactInfo />

          {/* Footer Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12 mt-12">
            {/* Company Info - Takes 2 columns on large screens */}
            <FooterCompanyInfo />

            {/* Quick Links */}
            <FooterQuickLinks />

            {/* Locations - Baku Districts */}
            <FooterLocations type="districts" />

            {/* Locations - Major Cities */}
            <FooterLocations type="cities" />

            {/* Support */}
            <FooterSupport />
          </div>
        </div>

        {/* Bottom Section */}
        <FooterBottom />
      </div>
    </footer>
  );
}

