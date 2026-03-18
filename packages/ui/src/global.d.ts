/**
 * Google Maps script injects these on window.
 * Avoid conflicts with app-level declarations.
 */
declare global {
  interface Window {
    google?: any;
    googleMapsScriptLoaded?: boolean;
  }
}

export {};
