'use client';

import { useEffect, useState, useRef } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { GoogleMap } from '../GoogleMap';
import { Button } from '@/design-system';

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  lat: number;
  lng: number;
  address?: string;
}

export function MapModal({ isOpen, onClose, lat, lng, address }: MapModalProps) {
  const { t } = useI18n();
  const [isMounted, setIsMounted] = useState(false);
  const [mapKey, setMapKey] = useState(0); // Key to force remount
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Reset map key when modal opens to force remount
  useEffect(() => {
    if (isOpen) {
      // Longer delay to ensure modal is fully rendered with dimensions
      const timer = setTimeout(() => {
        setMapKey(prev => prev + 1);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Trigger resize events after modal is fully visible
  useEffect(() => {
    if (isOpen && isMounted) {
      // Multiple resize triggers at different intervals to ensure map renders
      const timers = [
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
          if (window.google?.maps && mapContainerRef.current) {
            // Try to trigger resize on any existing map instances
            const mapDiv = mapContainerRef.current.querySelector('[data-map-container]');
            if (mapDiv) {
              window.google.maps.event.trigger(window.google.maps, 'resize');
            }
          }
        }, 400),
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
        }, 800),
        setTimeout(() => {
          window.dispatchEvent(new Event('resize'));
        }, 1200),
      ];
      return () => timers.forEach(timer => clearTimeout(timer));
    }
  }, [isOpen, isMounted]);

  if (!isOpen || !isMounted) return null;

  // Ensure lat and lng are numbers
  const latNum = typeof lat === 'number' ? lat : parseFloat(String(lat));
  const lngNum = typeof lng === 'number' ? lng : parseFloat(String(lng));

  // Validate coordinates
  if (isNaN(latNum) || isNaN(lngNum)) {
    console.error('Invalid coordinates:', { lat, lng });
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-gray-900">{t('map.locationOnMap')}</h2>
            {address && (
              <p className="text-sm text-gray-600 mt-1">{address}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="md"
            onClick={onClose}
            className="ml-4 p-2 hover:bg-gray-100 rounded-full transition-colors min-w-0 h-auto"
            aria-label={t('common.close')}
          >
            <svg
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </Button>
        </div>

        {/* Map */}
        <div 
          ref={mapContainerRef}
          className="flex-1 min-h-[400px] max-h-[calc(90vh-120px)]"
          style={{ minHeight: '400px', width: '100%', position: 'relative' }}
          data-map-container
        >
          <GoogleMap
            key={mapKey} // Force remount when modal opens
            initialCenter={{ lat: latNum, lng: lngNum }}
            markerPosition={{ lat: latNum, lng: lngNum }}
            height="100%"
            onLocationSelect={() => {}} // Read-only in modal
            className="rounded-b-xl"
            onMapReady={() => {
              // Trigger additional resize after map is ready
              setTimeout(() => {
                window.dispatchEvent(new Event('resize'));
                if (window.google?.maps) {
                  // Trigger resize on all map instances
                  window.google.maps.event.trigger(window.google.maps, 'resize');
                }
              }, 200);
            }}
          />
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <div className="flex items-center justify-between text-sm">
            <div className="text-gray-600">
              <span className="font-medium">{t('map.coordinates')}</span>{' '}
              <span className="font-mono">{latNum.toFixed(6)}, {lngNum.toFixed(6)}</span>
            </div>
            <a
              href={`https://www.google.com/maps?q=${latNum},${lngNum}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
            >
              {t('map.openInGoogleMaps')}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}



