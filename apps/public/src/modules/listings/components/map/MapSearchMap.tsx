'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';
import { loadGoogleMaps } from '@/shared/utils/googleMapsLoader';
import { MapBounds } from '../../hooks/map';

// Design system colors for map overlays (inline styles required by Google Maps API)
const MAP_COLORS = {
  primary: '#3B82F6',   // primary-500
  primaryLink: '#2563EB', // primary-600
  gray900: '#111827',
  gray600: '#4B5563',
  error: '#EF4444',     // error-500
} as const;

interface MapSearchMapProps {
  listings: ListingResponse[];
  hoveredListingId: string | null;
  selectedListingId: string | null;
  onBoundsChange: (bounds: MapBounds) => void;
  onMarkerClick: (listing: ListingResponse) => void;
  onMarkerHover: (id: string | null) => void;
}

/** Format price for marker label: "150K₼" or "1.2M₼" or "500₼" */
function formatMarkerPrice(price: number): string {
  if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1).replace('.0', '')}M₼`;
  if (price >= 1000) return `${Math.round(price / 1000)}K₼`;
  return `${Math.round(price)}₼`;
}

// Grid-based clustering: bucket markers by pixel position
interface ClusterBucket {
  listings: ListingResponse[];
  avgLat: number;
  avgLng: number;
}

function clusterListings(
  listings: ListingResponse[],
  map: any,
  gridSize: number = 60
): ClusterBucket[] {
  const projection = map.getProjection();
  if (!projection) return listings.map((l) => ({
    listings: [l],
    avgLat: l.address?.lat || 0,
    avgLng: l.address?.lng || 0,
  }));

  const buckets = new Map<string, ClusterBucket>();

  for (const listing of listings) {
    const lat = listing.address?.lat;
    const lng = listing.address?.lng;
    if (lat == null || lng == null) continue;

    const point = projection.fromLatLngToPoint(
      new window.google.maps.LatLng(lat, lng)
    );
    if (!point) continue;

    const zoom = map.getZoom() || 10;
    const scale = 1 << zoom;
    const px = Math.floor((point.x * scale) / gridSize);
    const py = Math.floor((point.y * scale) / gridSize);
    const key = `${px}_${py}`;

    const existing = buckets.get(key);
    if (existing) {
      existing.listings.push(listing);
      existing.avgLat =
        (existing.avgLat * (existing.listings.length - 1) + lat) / existing.listings.length;
      existing.avgLng =
        (existing.avgLng * (existing.listings.length - 1) + lng) / existing.listings.length;
    } else {
      buckets.set(key, { listings: [listing], avgLat: lat, avgLng: lng });
    }
  }

  return Array.from(buckets.values());
}

/** OverlayView subclass for price-label markers */
class PriceMarkerOverlay {
  private overlay: any;
  private div: HTMLDivElement | null = null;
  private listingId: string;
  private price: string;
  private position: any;
  private isHighlighted = false;
  private isCluster = false;
  private clusterCount = 0;
  private onClick: () => void;
  private onMouseEnter: () => void;
  private onMouseLeave: () => void;

  constructor(
    map: any,
    position: { lat: number; lng: number },
    listingId: string,
    price: string,
    isCluster: boolean,
    clusterCount: number,
    onClick: () => void,
    onMouseEnter: () => void,
    onMouseLeave: () => void
  ) {
    this.listingId = listingId;
    this.price = price;
    this.position = new window.google.maps.LatLng(position.lat, position.lng);
    this.isCluster = isCluster;
    this.clusterCount = clusterCount;
    this.onClick = onClick;
    this.onMouseEnter = onMouseEnter;
    this.onMouseLeave = onMouseLeave;

    this.overlay = new window.google.maps.OverlayView();
    this.overlay.onAdd = () => this.onAdd();
    this.overlay.draw = () => this.draw();
    this.overlay.onRemove = () => this.onRemove();
    this.overlay.setMap(map);
  }

  private onAdd() {
    this.div = document.createElement('div');
    this.div.style.position = 'absolute';
    this.div.style.cursor = 'pointer';
    this.div.style.transform = 'translate(-50%, -100%)';
    this.div.style.transition = 'transform 0.15s ease';
    this.div.style.zIndex = '100';
    this.updateStyle();

    this.div.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onClick();
    });
    this.div.addEventListener('mouseenter', () => this.onMouseEnter());
    this.div.addEventListener('mouseleave', () => this.onMouseLeave());

    const panes = this.overlay.getPanes();
    panes?.overlayMouseTarget?.appendChild(this.div);
  }

  private draw() {
    if (!this.div) return;
    const projection = this.overlay.getProjection();
    if (!projection) return;
    const pos = projection.fromLatLngToDivPixel(this.position);
    if (!pos) return;
    this.div.style.left = `${pos.x}px`;
    this.div.style.top = `${pos.y}px`;
  }

  private onRemove() {
    if (this.div?.parentNode) {
      this.div.parentNode.removeChild(this.div);
    }
    this.div = null;
  }

  private updateStyle() {
    if (!this.div) return;

    if (this.isCluster) {
      const size = Math.min(24 + this.clusterCount * 2, 48);
      this.div.innerHTML = `<div style="
        width: ${size}px; height: ${size}px;
        background: ${MAP_COLORS.primary}; color: white;
        border-radius: 50%; display: flex; align-items: center; justify-content: center;
        font-size: 12px; font-weight: 700;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        border: 2px solid white;
      ">${this.clusterCount}</div>`;
    } else {
      const bg = this.isHighlighted ? MAP_COLORS.error : MAP_COLORS.gray900;
      const scale = this.isHighlighted ? 'scale(1.15)' : 'scale(1)';
      const zIndex = this.isHighlighted ? '1000' : '100';
      this.div.style.zIndex = zIndex;
      this.div.style.transform = `translate(-50%, -100%) ${scale}`;
      this.div.innerHTML = `<div style="
        background: ${bg}; color: white;
        padding: 4px 8px; border-radius: 6px;
        font-size: 12px; font-weight: 700; white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        border: 1px solid rgba(255,255,255,0.2);
      ">${this.price}<div style="
        position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%);
        width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent;
        border-top: 6px solid ${bg};
      "></div></div>`;
    }
  }

  setHighlighted(value: boolean) {
    if (this.isHighlighted === value) return;
    this.isHighlighted = value;
    this.updateStyle();
  }

  remove() {
    this.overlay.setMap(null);
  }

  getId() {
    return this.listingId;
  }
}

export function MapSearchMap({
  listings,
  hoveredListingId,
  selectedListingId,
  onBoundsChange,
  onMarkerClick,
  onMarkerHover,
}: MapSearchMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<Map<string, PriceMarkerOverlay>>(new Map());
  const infoWindowRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const [apiError, setApiError] = useState(false);

  // Initialize map
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await loadGoogleMaps();
      } catch {
        if (!cancelled) setApiError(true);
        return;
      }

      if (cancelled || !mapRef.current || mapInstanceRef.current) return;

      const map = new window.google.maps.Map(mapRef.current, {
        center: { lat: 40.4093, lng: 49.8671 }, // Baku
        zoom: 13,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        gestureHandling: 'greedy',
      });

      mapInstanceRef.current = map;
      infoWindowRef.current = new window.google.maps.InfoWindow();

      // Fire bounds on idle
      map.addListener('idle', () => {
        const b = map.getBounds();
        if (!b) return;
        const sw = b.getSouthWest();
        const ne = b.getNorthEast();
        onBoundsChange({
          swLat: sw.lat(),
          swLng: sw.lng(),
          neLat: ne.lat(),
          neLng: ne.lng(),
        });
      });

      setMapReady(true);
    }

    init();
    return () => { cancelled = true; };
  }, [onBoundsChange]);

  // Update markers when listings change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    // Cluster listings
    const clusters = clusterListings(listings, map);

    for (const bucket of clusters) {
      if (bucket.listings.length === 0) continue;

      const isCluster = bucket.listings.length > 1;
      const primary = bucket.listings[0];
      const id = isCluster ? `cluster_${bucket.avgLat}_${bucket.avgLng}` : primary.id;
      const price = isCluster ? '' : formatMarkerPrice(primary.price);

      const marker = new PriceMarkerOverlay(
        map,
        { lat: bucket.avgLat, lng: bucket.avgLng },
        id,
        price,
        isCluster,
        bucket.listings.length,
        () => {
          if (isCluster) {
            // Zoom into cluster
            map.setZoom((map.getZoom() || 13) + 2);
            map.panTo({ lat: bucket.avgLat, lng: bucket.avgLng });
          } else {
            onMarkerClick(primary);
            // Show info window
            showInfoWindow(primary, map);
          }
        },
        () => {
          if (!isCluster) onMarkerHover(primary.id);
        },
        () => {
          if (!isCluster) onMarkerHover(null);
        }
      );

      markersRef.current.set(id, marker);
    }
  }, [listings, mapReady, onMarkerClick, onMarkerHover]);

  // Highlight marker on hover/select
  useEffect(() => {
    markersRef.current.forEach((marker) => {
      const id = marker.getId();
      marker.setHighlighted(id === hoveredListingId || id === selectedListingId);
    });
  }, [hoveredListingId, selectedListingId]);

  const showInfoWindow = useCallback((listing: ListingResponse, map: any) => {
    const iw = infoWindowRef.current;
    if (!iw) return;

    const price = Math.round(listing.price)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const media = listing.media?.find((m) => m.isPrimary) || listing.media?.[0];
    const imgHtml = media
      ? `<img src="${media.url}" style="width:180px;height:120px;object-fit:cover;border-radius:6px;margin-bottom:6px;" />`
      : '';

    iw.setContent(`
      <div style="min-width:180px;font-family:system-ui,sans-serif;">
        ${imgHtml}
        <div style="font-weight:700;font-size:14px;color:${MAP_COLORS.gray900};">${price}₼</div>
        <div style="font-size:12px;color:${MAP_COLORS.gray600};margin-top:2px;">
          ${listing.address?.city || ''}${listing.address?.district ? `, ${listing.address.district}` : ''}
        </div>
        <a href="/listings/${listing.id}" style="font-size:12px;color:${MAP_COLORS.primaryLink};text-decoration:none;margin-top:4px;display:inline-block;">
          Ətraflı bax →
        </a>
      </div>
    `);
    iw.setPosition({ lat: listing.address?.lat || 0, lng: listing.address?.lng || 0 });
    iw.open(map);
  }, []);

  // Center on selected listing
  useEffect(() => {
    if (!selectedListingId || !mapInstanceRef.current) return;
    const listing = listings.find((l) => l.id === selectedListingId);
    if (listing?.address?.lat && listing?.address?.lng) {
      mapInstanceRef.current.panTo({
        lat: listing.address.lat,
        lng: listing.address.lng,
      });
      showInfoWindow(listing, mapInstanceRef.current);
    }
  }, [selectedListingId, listings, showInfoWindow]);

  if (apiError) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-100">
        <div className="text-center p-6">
          <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <p className="text-sm text-gray-600 font-medium">Xəritə yüklənə bilmədi</p>
          <p className="text-xs text-gray-400 mt-1">Google Maps API açarını yoxlayın</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative">
      <div ref={mapRef} className="absolute inset-0" />
      {!mapReady && (
        <div className="absolute inset-0 bg-gray-100 animate-pulse flex items-center justify-center">
          <div className="text-sm text-gray-400">Xəritə yüklənir...</div>
        </div>
      )}
    </div>
  );
}
