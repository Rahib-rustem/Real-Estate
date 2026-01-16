'use client';

import { useEffect, useRef, useState } from 'react';

interface GoogleMapProps {
  onLocationSelect?: (location: { lat: number; lng: number; address?: string }) => void;
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
  className?: string;
  height?: string;
  markerPosition?: { lat: number; lng: number } | null;
  onMapReady?: () => void;
}

declare global {
  interface Window {
    google: any;
    googleMapsScriptLoaded?: boolean;
  }
}

// Track if script is already loading/loaded globally
let mapScriptLoading = false;
let mapScriptLoaded = false;

export function GoogleMap({
  onLocationSelect,
  initialCenter = { lat: 40.4093, lng: 49.8671 }, // Baku center
  initialZoom = 13,
  className = '',
  height = '400px',
  markerPosition,
  onMapReady,
}: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const initializationAttemptedRef = useRef(false); // Track if we've attempted initialization
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Callback ref to detect when DOM element is mounted
  const setMapRef = (element: HTMLDivElement | null) => {
    mapRef.current = element;
    // When element is mounted and Google Maps is ready, initialize
    // Allow initialization even if flag is set, as long as map isn't actually initialized
    if (element && !isInitialized && window.google?.maps) {
      console.log('✅ Map element mounted, waiting for dimensions...');
      // Wait a bit longer to ensure element has dimensions
      setTimeout(() => {
        if (mapRef.current && !isInitialized) {
          const rect = mapRef.current.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            console.log('✅ Map element has dimensions, initializing...');
            initializationAttemptedRef.current = true;
            initializeMap();
          } else {
            console.warn('⚠️ Map element has no dimensions yet, retrying...');
            // Retry after a bit more time
            setTimeout(() => {
              if (mapRef.current && !isInitialized) {
                initializationAttemptedRef.current = true;
                initializeMap();
              }
            }, 200);
          }
        }
      }, 200);
    }
  };

  useEffect(() => {
    const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    
    console.log('🗺️ Google Map - API Key check:', GOOGLE_MAPS_API_KEY ? 'Found' : 'Missing');
    
    // Check if API key is configured
    if (!GOOGLE_MAPS_API_KEY || GOOGLE_MAPS_API_KEY === 'YOUR_API_KEY_HERE') {
      console.warn('⚠️ Google Maps API key not configured. Map will not load.');
      setApiKeyMissing(true);
      setIsLoading(false);
      return;
    }

    // Don't re-initialize if already initialized or if we've already attempted
    if (isInitialized || initializationAttemptedRef.current) {
      return;
    }

    // Load Google Maps API script only once
    if (window.google && window.google.maps) {
      // Already loaded, wait for ref to be ready
      console.log('✅ Google Maps already loaded, waiting for map ref...');
      // Don't set the flag here - let the callback ref handle it
      // Use a more robust check with multiple attempts
      let attempts = 0;
      const maxAttempts = 30; // 3 seconds total (30 * 100ms)
      const checkRef = setInterval(() => {
        attempts++;
        if (mapRef.current && !isInitialized) {
          const rect = mapRef.current.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            clearInterval(checkRef);
            console.log('✅ Map ref found with dimensions, initializing...');
            initializationAttemptedRef.current = true;
            initializeMap();
          } else if (attempts >= maxAttempts) {
            clearInterval(checkRef);
            console.warn('⚠️ Map ref still has no dimensions after multiple attempts');
            setIsLoading(false);
          }
        } else if (attempts >= maxAttempts) {
          clearInterval(checkRef);
          console.warn('⚠️ Map ref still not available after multiple attempts');
          setIsLoading(false);
        }
      }, 100);
      return () => clearInterval(checkRef);
    } else if (!mapScriptLoading && !mapScriptLoaded) {
      // Check if script tag already exists
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        console.log('📜 Google Maps script exists, waiting for load...');
        // Script exists, wait for it to load
        const checkGoogle = setInterval(() => {
          if (window.google && window.google.maps) {
            clearInterval(checkGoogle);
            mapScriptLoaded = true;
            console.log('✅ Google Maps loaded from existing script');
            // Wait for ref to be ready with dimensions
            const checkRef = setInterval(() => {
              if (mapRef.current && !isInitialized) {
                const rect = mapRef.current.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                  clearInterval(checkRef);
                  initializationAttemptedRef.current = true;
                  initializeMap();
                }
              }
            }, 50);
            setTimeout(() => clearInterval(checkRef), 3000);
          }
        }, 100);
        
        // Timeout after 10 seconds
        setTimeout(() => {
          clearInterval(checkGoogle);
          if (!window.google?.maps) {
            console.error('❌ Google Maps failed to load after 10 seconds');
            setApiKeyMissing(true);
            setIsLoading(false);
          }
        }, 10000);
      } else {
        // Load script
        console.log('📥 Loading Google Maps script...');
        mapScriptLoading = true;
        // Don't set flag here - wait for script to load and ref to be ready
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&language=az`;
        script.async = true;
        script.defer = true;
        script.id = 'google-maps-script';
        
        script.onload = () => {
          mapScriptLoading = false;
          mapScriptLoaded = true;
          window.googleMapsScriptLoaded = true;
          console.log('✅ Google Maps script loaded successfully');
          // Wait for ref to be ready with dimensions
          const checkRef = setInterval(() => {
            if (mapRef.current && !isInitialized) {
              const rect = mapRef.current.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                clearInterval(checkRef);
                initializationAttemptedRef.current = true;
                initializeMap();
              }
            }
          }, 50);
          setTimeout(() => {
            clearInterval(checkRef);
            if (!mapRef.current && !isInitialized) {
              console.warn('⚠️ Map ref not available after script load');
            }
          }, 3000);
        };
        
        script.onerror = (error) => {
          mapScriptLoading = false;
          console.error('❌ Failed to load Google Maps script:', error);
          setApiKeyMissing(true);
          setIsLoading(false);
        };
        
        document.head.appendChild(script);
      }
    }
  }, []);

  // Watch for mapRef to become available (when component becomes visible)
  // This handles the case when map is conditionally rendered (showMap state)
  useEffect(() => {
    if (isInitialized || !window.google?.maps) {
      return;
    }

    // Check if ref is available
    if (mapRef.current) {
      const rect = mapRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        // Element has dimensions, safe to initialize
        if (!initializationAttemptedRef.current) {
          console.log('✅ Map ref became available with dimensions, initializing...');
          initializationAttemptedRef.current = true;
          // Small delay to ensure DOM is fully ready
          const timer = setTimeout(() => {
            if (mapRef.current && !isInitialized) {
              initializeMap();
            }
          }, 100);
          return () => clearTimeout(timer);
        }
      }
    }
  }, [isInitialized, markerPosition]); // Re-check when component state or marker position changes

  const initializeMap = () => {
    if (!mapRef.current) {
      console.warn('⚠️ Map ref not available');
      setIsLoading(false);
      return;
    }
    if (!window.google?.maps) {
      console.warn('⚠️ Google Maps API not available');
      setIsLoading(false);
      return;
    }
    if (isInitialized) {
      console.log('ℹ️ Map already initialized');
      return;
    }

    try {
      console.log('🔧 Initializing Google Map...');
      
      // Use markerPosition as center if available, otherwise use initialCenter
      const center = markerPosition || initialCenter;
      console.log('📍 Map center:', center);
      
      // Ensure map div has dimensions
      if (mapRef.current) {
        const rect = mapRef.current.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          console.warn('⚠️ Map container has no dimensions, waiting...');
          setTimeout(() => initializeMap(), 100);
          return;
        }
      }
      
      // Create map
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center: center,
        zoom: initialZoom,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
        zoomControl: true,
      });

      // Add click listener to select location
      mapInstanceRef.current.addListener('click', (e: any) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();

        // Update marker position immediately (visual feedback)
        if (markerRef.current) {
          markerRef.current.setPosition({ lat, lng });
        } else {
          markerRef.current = new window.google.maps.Marker({
            position: { lat, lng },
            map: mapInstanceRef.current,
            draggable: true,
            animation: window.google.maps.Animation.DROP,
          });

          // Add drag listener
          markerRef.current.addListener('dragend', (e: any) => {
            const newLat = e.latLng.lat();
            const newLng = e.latLng.lng();
            if (onLocationSelect) {
              onLocationSelect({ lat: newLat, lng: newLng });
            }
          });
        }

        // Reverse geocode to get address (async, don't block)
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results: any[], status: string) => {
          if (status === 'OK' && results[0] && onLocationSelect) {
            onLocationSelect({
              lat,
              lng,
              address: results[0].formatted_address,
            });
          } else if (onLocationSelect) {
            onLocationSelect({ lat, lng });
          }
        });
      });

      // Set initial marker if provided
      if (markerPosition) {
        markerRef.current = new window.google.maps.Marker({
          position: markerPosition,
          map: mapInstanceRef.current,
          draggable: true,
          animation: window.google.maps.Animation.DROP,
        });

        markerRef.current.addListener('dragend', (e: any) => {
          const newLat = e.latLng.lat();
          const newLng = e.latLng.lng();
          if (onLocationSelect) {
            onLocationSelect({ lat: newLat, lng: newLng });
          }
        });

        mapInstanceRef.current.setCenter(markerPosition);
      }

      setIsInitialized(true);
      setIsLoading(false);
      console.log('✅ Google Map initialized successfully');
      onMapReady?.();
      
      // Trigger resize event to ensure map renders properly
      setTimeout(() => {
        if (window.google?.maps && mapInstanceRef.current) {
          window.google.maps.event.trigger(mapInstanceRef.current, 'resize');
          console.log('🔄 Map resize triggered');
        }
      }, 100);
    } catch (error) {
      console.error('❌ Failed to initialize Google Map:', error);
      setApiKeyMissing(true);
      setIsLoading(false);
    }
  };

  // Update marker position when prop changes (only if map is initialized)
  useEffect(() => {
    if (!isInitialized || !mapInstanceRef.current) {
      return;
    }

    if (markerPosition) {
      if (markerRef.current) {
        // Update existing marker position only if it changed
        const currentPos = markerRef.current.getPosition();
        if (currentPos) {
          const currentLat = currentPos.lat();
          const currentLng = currentPos.lng();
          const latDiff = Math.abs(currentLat - markerPosition.lat);
          const lngDiff = Math.abs(currentLng - markerPosition.lng);
          
          // Only update if position changed significantly (avoid infinite loop)
          if (latDiff > 0.000001 || lngDiff > 0.000001) {
            markerRef.current.setPosition(markerPosition);
            mapInstanceRef.current.setCenter(markerPosition);
          }
        } else {
          markerRef.current.setPosition(markerPosition);
          mapInstanceRef.current.setCenter(markerPosition);
        }
      } else {
        // Create marker if it doesn't exist
        markerRef.current = new window.google.maps.Marker({
          position: markerPosition,
          map: mapInstanceRef.current,
          draggable: true,
          animation: window.google.maps.Animation.DROP,
        });

        markerRef.current.addListener('dragend', (e: any) => {
          const newLat = e.latLng.lat();
          const newLng = e.latLng.lng();
          if (onLocationSelect) {
            onLocationSelect({ lat: newLat, lng: newLng });
          }
        });

        mapInstanceRef.current.setCenter(markerPosition);
      }
    }
  }, [markerPosition, isInitialized, onLocationSelect]);

  if (apiKeyMissing) {
    return (
      <div className={`w-full ${height} border-2 border-gray-200 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center ${className}`}>
        <div className="text-center p-4">
          <svg className="w-12 h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <p className="text-sm text-gray-600 mb-1 font-medium">Google Maps API açarı konfiqurasiya edilməyib</p>
          <p className="text-xs text-gray-500 mb-2">Xəritəni aktivləşdirmək üçün .env.local faylına NEXT_PUBLIC_GOOGLE_MAPS_API_KEY əlavə edin</p>
          <p className="text-xs text-gray-400">Koordinatları əl ilə daxil edə bilərsiniz</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={`w-full ${height} border-2 border-gray-200 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-sm text-gray-500 mt-2">Xəritə yüklənir...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={setMapRef}
      className={`w-full ${height} border-2 border-gray-200 rounded-xl overflow-hidden ${className}`}
      style={{ minHeight: height, width: '100%', position: 'relative' }}
    />
  );
}

