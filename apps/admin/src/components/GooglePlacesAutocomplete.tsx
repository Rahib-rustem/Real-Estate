import { useEffect, useRef, useState } from 'react';

interface GooglePlacesAutocompleteProps {
  onPlaceSelect: (place: { lat: number; lng: number; name: string }) => void;
  placeholder?: string;
  className?: string;
  value?: string;
  onChange?: (value: string) => void;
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
  placeholder = 'Search for a location...',
  className = '',
  value,
  onChange,
}: GooglePlacesAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    // Check if API key is configured
    if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === 'YOUR_API_KEY_HERE') {
      setApiKeyMissing(true);
      return;
    }

    // Load Google Maps Places API script only once
    if (window.google && window.google.maps && window.google.maps.places) {
      // Already loaded, initialize immediately
      initializeAutocomplete();
    } else if (!scriptLoading && !scriptLoaded) {
      // Check if script tag already exists
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        // Script exists, wait for it to load
        const checkGoogle = setInterval(() => {
          if (window.google && window.google.maps && window.google.maps.places) {
            clearInterval(checkGoogle);
            scriptLoaded = true;
            initializeAutocomplete();
          }
        }, 100);
        
        // Timeout after 10 seconds
        setTimeout(() => {
          clearInterval(checkGoogle);
        }, 10000);
      } else {
        // Load script
        scriptLoading = true;
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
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
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const initializeAutocomplete = () => {
    if (!inputRef.current || !window.google?.maps?.places || isInitialized) return;

    try {
      autocompleteRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
        types: ['geocode'],
        fields: ['geometry', 'name', 'formatted_address'],
      });

      autocompleteRef.current.addListener('place_changed', () => {
        const place = autocompleteRef.current.getPlace();
        if (place.geometry) {
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          onPlaceSelect({
            lat,
            lng,
            name: place.name || place.formatted_address || '',
          });
          if (onChange) {
            onChange(place.name || place.formatted_address || '');
          }
        }
      });
      
      setIsInitialized(true);
    } catch (error) {
      console.error('Failed to initialize Google Places Autocomplete:', error);
      setApiKeyMissing(true);
    }
  };

  if (apiKeyMissing) {
    return (
      <div className="text-sm text-gray-500 italic">
        Google Maps API key not configured. Please add VITE_GOOGLE_MAPS_API_KEY to your .env file.
        <br />
        <span className="text-xs">You can still enter coordinates manually below.</span>
      </div>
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
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${className}`}
      />
      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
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

