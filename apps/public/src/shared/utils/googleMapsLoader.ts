let loadPromise: Promise<void> | null = null;

declare global {
  interface Window {
    google?: any;
    googleMapsScriptLoaded?: boolean;
  }
}

/**
 * Load Google Maps API script once, returns a promise that resolves when ready.
 * Safe to call multiple times — deduplicates via shared promise.
 */
export function loadGoogleMaps(): Promise<void> {
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<void>((resolve, reject) => {
    // Already loaded
    if (window.google?.maps) {
      resolve();
      return;
    }

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
      reject(new Error('Google Maps API key not configured'));
      loadPromise = null;
      return;
    }

    // Check if script tag already exists
    const existing = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existing) {
      const check = setInterval(() => {
        if (window.google?.maps) {
          clearInterval(check);
          resolve();
        }
      }, 100);
      setTimeout(() => {
        clearInterval(check);
        if (!window.google?.maps) {
          reject(new Error('Google Maps failed to load'));
          loadPromise = null;
        }
      }, 10000);
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=az`;
    script.async = true;
    script.defer = true;
    script.id = 'google-maps-script';

    script.onload = () => {
      window.googleMapsScriptLoaded = true;
      resolve();
    };
    script.onerror = () => {
      reject(new Error('Failed to load Google Maps script'));
      loadPromise = null;
    };

    document.head.appendChild(script);
  });

  return loadPromise;
}
