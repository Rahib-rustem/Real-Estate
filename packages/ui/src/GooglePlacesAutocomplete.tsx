import React, { useEffect, useRef, useState } from 'react';

export interface PlaceResult {
  lat: number;
  lng: number;
  name: string;
  formattedAddress?: string;
}

export interface GooglePlacesAutocompleteProps {
  onPlaceSelect?: (place: PlaceResult) => void;
  placeholder?: string;
  className?: string;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** API key. If not provided, tries NEXT_PUBLIC_GOOGLE_MAPS_API_KEY or VITE_GOOGLE_MAPS_API_KEY */
  apiKey?: string;
  /** Restrict to country (e.g. 'az' for Azerbaijan) */
  country?: string;
  /** Language for results (e.g. 'az') */
  language?: string;
}

function getApiKey(override?: string): string | undefined {
  if (override) return override;
  if (typeof process !== 'undefined' && (process as any).env?.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (process as any).env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  }
  if (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY) {
    return (import.meta as any).env.VITE_GOOGLE_MAPS_API_KEY;
  }
  return undefined;
}

// Window.google is provided by Google Maps script; avoid declare global to prevent conflicts

let scriptLoading = false;
let scriptLoaded = false;

const defaultInputClass = 'w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

export function GooglePlacesAutocomplete({
  onPlaceSelect,
  placeholder = 'Ünvan axtarın...',
  className = '',
  value,
  onChange,
  disabled = false,
  apiKey: apiKeyOverride,
  country = 'az',
  language = 'az',
}: GooglePlacesAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const apiKey = getApiKey(apiKeyOverride);

  useEffect(() => {
    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
      setApiKeyMissing(true);
      return;
    }

    if (window.google?.maps?.places) {
      initializeAutocomplete();
    } else if (!scriptLoading && !scriptLoaded) {
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        const checkGoogle = setInterval(() => {
          if (window.google?.maps?.places) {
            clearInterval(checkGoogle);
            scriptLoaded = true;
            initializeAutocomplete();
          }
        }, 100);
        setTimeout(() => clearInterval(checkGoogle), 10000);
      } else {
        scriptLoading = true;
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=${language}`;
        script.async = true;
        script.defer = true;
        script.id = 'google-maps-places-script';
        script.onload = () => {
          scriptLoading = false;
          scriptLoaded = true;
          window.googleMapsScriptLoaded = true;
          initializeAutocomplete();
        };
        script.onerror = () => {
          scriptLoading = false;
          setApiKeyMissing(true);
        };
        document.head.appendChild(script);
      }
    }

    return () => {
      if (autocompleteRef.current && window.google?.maps?.event) {
        try {
          window.google.maps.event.clearInstanceListeners(autocompleteRef.current);
        } catch {
          // Ignore
        }
      }
    };
  }, [apiKey]);

  const initializeAutocomplete = () => {
    if (!inputRef.current || !window.google?.maps?.places || isInitialized || disabled) return;
    try {
      autocompleteRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ['geocode', 'establishment'],
        fields: ['geometry', 'name', 'formatted_address', 'address_components'],
        componentRestrictions: country ? { country } : undefined,
      });
      autocompleteRef.current.addListener('place_changed', () => {
        const place = autocompleteRef.current.getPlace();
        if (place?.geometry) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          const formattedAddress = place.formatted_address || place.name || '';
          const result: PlaceResult = {
            lat,
            lng,
            name: place.name || formattedAddress,
            formattedAddress,
          };
          onPlaceSelect?.(result);
          onChange?.(formattedAddress);
        }
      });
      setIsInitialized(true);
    } catch {
      setApiKeyMissing(true);
    }
  };

  useEffect(() => {
    if (!disabled && window.google?.maps?.places && !isInitialized) {
      initializeAutocomplete();
    }
  }, [disabled, isInitialized]);

  const inputClass = `${defaultInputClass} ${className}`.trim();

  if (apiKeyMissing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange?.((e.target as HTMLInputElement).value)}
        placeholder={placeholder}
        disabled={disabled}
        className={inputClass}
      />
    );
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange?.((e.target as HTMLInputElement).value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`${inputClass} pr-12`}
      />
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </div>
    </div>
  );
}
