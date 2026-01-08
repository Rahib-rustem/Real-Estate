'use client';

import { LanguageSwitcher } from '../LanguageSwitcher';

const currentYear = new Date().getFullYear();

export function FooterBottom() {
  return (
    <div className="border-t border-gray-800/50 pt-8 pb-8">
      {/* Legal Disclaimer */}
      <div className="mb-6 text-sm text-gray-400 text-center max-w-4xl mx-auto leading-relaxed">
        <p className="opacity-80">
          Saytın Administrasiyası reklam bannerlərinin və yerləşdirilmiş elanların məzmununa görə məsuliyyət daşımır.
        </p>
      </div>
      
      {/* Copyright & Language Switcher */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-sm">
        <div className="text-center space-y-2">
          <p className="text-gray-400">
            &copy; {currentYear} Daşınmaz Əmlak. Bütün hüquqlar qorunur.
          </p>
          <p className="text-gray-500 text-xs">VÖEN: [YOUR_TAX_ID]</p>
        </div>
        
        {/* Language Switcher */}
        <div className="flex items-center gap-3 px-4 py-2 bg-gray-800/50 rounded-lg border border-gray-700/50">
          <span className="text-gray-400 text-xs font-medium uppercase tracking-wider">Dil:</span>
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
}

