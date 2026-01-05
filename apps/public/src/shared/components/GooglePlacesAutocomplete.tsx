'use client';

import { useEffect, useRef, useState } from 'react';

interface GooglePlacesAutocompleteProps {
  onPlaceSelect?: (place: { lat: number; lng: number; name: string; formattedAddress: string }) => void;
  placeholder?: string;
  className?: string;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}

declare global {
  interface Window {
    google: any;
    googleMapsScriptLoaded?: boolean;
  }
}

// Track if script is already loading/loaded globally
let scriptLoading = false;
let scriptLoaded = false;

export function GooglePlacesAutocomplete({
  onPlaceSelect,
  placeholder = 'Ünvan axtarın...',
  className = '',
  value,
  onChange,
  disabled = false,
}: GooglePlacesAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    
    console.log('🔑 Google Maps API Key check:', GOOGLE_MAPS_API_KEY ? 'Found' : 'Missing');
    
    // Check if API key is configured
    if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === 'YOUR_API_KEY_HERE') {
      console.warn('⚠️ Google Maps API key not configured. Autocomplete will not work, but manual input is still available.');
      setApiKeyMissing(true);
      return;
    }

    // Load Google Maps Places API script only once
    if (window.google && window.google.maps && window.google.maps.places) {
      // Already loaded, initialize immediately
      console.log('✅ Google Maps already loaded, initializing autocomplete...');
      initializeAutocomplete();
    } else if (!scriptLoading && !scriptLoaded) {
      // Check if script tag already exists
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        console.log('📜 Google Maps script exists, waiting for load...');
        // Script exists, wait for it to load
        const checkGoogle = setInterval(() => {
          if (window.google && window.google.maps && window.google.maps.places) {
            clearInterval(checkGoogle);
            scriptLoaded = true;
            console.log('✅ Google Maps loaded from existing script');
            initializeAutocomplete();
          }
        }, 100);
        
        // Timeout after 10 seconds
        setTimeout(() => {
          clearInterval(checkGoogle);
          if (!window.google?.maps?.places) {
            console.error('❌ Google Maps failed to load after 10 seconds');
            setApiKeyMissing(true);
          }
        }, 10000);
      } else {
        // Load script
        console.log('📥 Loading Google Maps script...');
        scriptLoading = true;
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&language=az`;
        script.async = true;
        script.defer = true;
        script.id = 'google-maps-places-script';
        
        script.onload = () => {
          scriptLoading = false;
          scriptLoaded = true;
          window.googleMapsScriptLoaded = true;
          console.log('✅ Google Maps script loaded successfully');
          initializeAutocomplete();
        };
        
        script.onerror = (error) => {
          scriptLoading = false;
          console.error('❌ Failed to load Google Maps script:', error);
          setApiKeyMissing(true);
        };
        
        document.head.appendChild(script);
      }
    }

    return () => {
      if (autocompleteRef.current && window.google?.maps?.event) {
        try {
          window.google.maps.event.clearInstanceListeners(autocompleteRef.current);
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const initializeAutocomplete = () => {
    if (!inputRef.current) {
      console.warn('⚠️ Input ref not available for autocomplete');
      return;
    }
    if (!window.google?.maps?.places) {
      console.warn('⚠️ Google Maps Places API not available');
      return;
    }
    if (isInitialized) {
      console.log('ℹ️ Autocomplete already initialized');
      return;
    }
    if (disabled) {
      console.log('ℹ️ Autocomplete disabled');
      return;
    }

    try {
      console.log('🔧 Initializing Google Places Autocomplete...');
      autocompleteRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ['geocode', 'establishment'],
        fields: ['geometry', 'name', 'formatted_address', 'address_components'],
        componentRestrictions: { country: 'az' }, // Restrict to Azerbaijan
      });

      autocompleteRef.current.addListener('place_changed', () => {
        const place = autocompleteRef.current.getPlace();
        console.log('📍 Place selected:', place);
        if (place.geometry) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          const formattedAddress = place.formatted_address || place.name || '';
          
          console.log('✅ Place coordinates:', { lat, lng, address: formattedAddress });
          
          if (onPlaceSelect) {
            onPlaceSelect({
              lat,
              lng,
              name: place.name || formattedAddress,
              formattedAddress,
            });
          }
          if (onChange) {
            onChange(formattedAddress);
          }
        } else {
          console.warn('⚠️ Selected place has no geometry');
        }
      });
      
      setIsInitialized(true);
      console.log('✅ Google Places Autocomplete initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Google Places Autocomplete:', error);
      setApiKeyMissing(true);
    }
  };

  // Re-initialize if disabled state changes
  useEffect(() => {
    if (!disabled && window.google?.maps?.places && !isInitialized) {
      initializeAutocomplete();
    }
  }, [disabled, isInitialized]);

  if (apiKeyMissing) {
    // Don't show error, just allow manual input
    return (
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => {
          if (onChange) onChange(e.target.value);
        }}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${className}`}
      />
    );
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => {
          if (onChange) onChange(e.target.value);
        }}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-12 ${className}`}
      />
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg
          className="w-5 h-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </div>
    </div>
  );
}

