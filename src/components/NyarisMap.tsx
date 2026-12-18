'use client';

import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { AggregateMetric, TrafficReport } from '@/lib/types';

export interface MapFeature {
  type: 'Feature';
  id: string;
  properties: AggregateMetric;
  geometry:
    | { type: 'LineString'; coordinates: [number, number][] }
    | { type: 'Point'; coordinates: [number, number] };
}

export interface MapRouteOverlay {
  id: string;
  isRecommended: boolean;
  geometry: [number, number][];
}

interface NyarisMapProps {
  features: MapFeature[];
  reports: TrafficReport[];
  cityFocus: 'all' | 'Sidoarjo' | 'Semarang';
  routes: MapRouteOverlay[];
  selectedRouteId: string | null;
  origin: [number, number] | null;
  destination: [number, number] | null;
  pickMode: 'origin' | 'destination' | null;
  onMapPick: (coords: [number, number]) => void;
  onSelectLocation: (id: string) => void;
  currentLocation: [number, number] | null;
  deviceHeading?: number | null;
  navigationActive: boolean;
  activeRouteGeometry: [number, number][];
}

const CITY_CENTERS: Record<
  'all' | 'Sidoarjo' | 'Semarang',
  { center: [number, number]; zoom: number }
> = {
  Sidoarjo: { center: [112.7215, -7.405], zoom: 12.1 },
  Semarang: { center: [110.427, -7.022], zoom: 12.3 },
  all: { center: [111.6, -7.22], zoom: 7.5 },
};

function getMetricColor(status: string, rate: number | null): string {
  if (status === 'UNKNOWN' || rate === null) return '#64748b';
  if (rate >= 0.8) return '#dc2626';
  if (rate >= 0.3) return '#d97706';
  return '#059669';
}

export function NyarisMap({
  features,
  reports,
  cityFocus,
  routes,
  selectedRouteId,
  origin,
  destination,
  pickMode,
  onMapPick,
  onSelectLocation,
  currentLocation,
  deviceHeading = null,
  navigationActive,
  activeRouteGeometry,
}: NyarisMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);
  const currentMarkerRef = useRef<maplibregl.Marker | null>(null);
  const headingConeRef = useRef<HTMLDivElement | null>(null);
  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);

  useEffect(() => {
    pickModeRef.current = pickMode;
    onMapPickRef.current = onMapPick;
  }, [pickMode, onMapPick]);


  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

    const initial = CITY_CENTERS[cityFocus];
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/bright',
      center: initial.center,
      zoom: initial.zoom,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl(), 'bottom-right');

    map.on('load', () => {
      map.addSource('nyaris-segments', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addSource('nyaris-routes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addSource('nyaris-reports', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Risk road segments (hidden straight-line segments to avoid cutting across buildings)
      map.addLayer({
        id: 'segments-line',
        type: 'line',
        source: 'nyaris-segments',
        layout: { visibility: 'none' },
      });

      // Alternative routes (unselected)
      map.addLayer({
        id: 'routes-alt',
        type: 'line',
        source: 'nyaris-routes',
        filter: ['==', ['get', 'selected'], false],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#94a3b8',
          'line-width': 5,
          'line-opacity': 0.75,
          'line-dasharray': [2, 1.5],
        },
      });

      // Selected route casing
      map.addLayer({
        id: 'routes-selected-casing',
        type: 'line',
        source: 'nyaris-routes',
        filter: ['==', ['get', 'selected'], true],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': 10,
          'line-opacity': 0.95,
        },
      });

      // Selected route fill
      map.addLayer({
        id: 'routes-selected',
        type: 'line',
        source: 'nyaris-routes',
        filter: ['==', ['get', 'selected'], true],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['case', ['==', ['get', 'isRecommended'], true], '#059669', '#2563eb'],
          'line-width': 6.5,
          'line-opacity': 0.98,
        },
      });

      // Titik Rawan (Accident / Near Miss / Hazard Pins)
      map.addLayer({
        id: 'reports-halo',
        type: 'circle',
        source: 'nyaris-reports',
        paint: {
          'circle-radius': 11,
          'circle-color': [
            'match',
            ['get', 'type'],
            'crash',
            'rgba(225, 29, 72, 0.22)',
            'hazard',
            'rgba(202, 138, 4, 0.22)',
            'rgba(234, 88, 12, 0.22)',
          ],
        },
      });

      map.addLayer({
        id: 'reports-pins',
        type: 'circle',
        source: 'nyaris-reports',
        paint: {
          'circle-radius': 6.5,
          'circle-color': [
            'match',
            ['get', 'type'],
            'crash',
            '#e11d48',
            'hazard',
            '#ca8a04',
            '#ea580c',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });

      // Click on report pin -> show crisp popup
      map.on('click', 'reports-pins', (e) => {
        if (pickModeRef.current) return;
        const feat = e.features?.[0];
        if (!feat || feat.geometry.type !== 'Point') return;
        const props = feat.properties as {
          type: string;
          category: string;
          cause?: string;
          locationName: string;
          details: string;
          mode: string;
          occurredAt?: string;
          targetId: string;
        };

        const typeLabel =
          props.type === 'crash'
            ? 'Kecelakaan'
            : props.type === 'hazard'
              ? 'Bahaya Jalan'
              : 'Hampir Celaka (Near Miss)';
        const badgeColor =
          props.type === 'crash'
            ? 'background:#ffe4e6;color:#be123c;'
            : props.type === 'hazard'
              ? 'background:#fef9c3;color:#a16207;'
              : 'background:#ffedd5;color:#c2410c;';

        const formattedTime = props.occurredAt
          ? new Date(props.occurredAt).toLocaleString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : null;

        new maplibregl.Popup({ offset: 12 })
          .setLngLat(feat.geometry.coordinates as [number, number])
          .setHTML(
            `<div style="font-family:sans-serif;font-size:12px;">
              <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-weight:700;font-size:10px;${badgeColor}">${typeLabel}</span>
              <div style="font-weight:700;margin-top:6px;color:#0f172a;">${props.category}</div>
              <div style="font-size:11px;color:#475569;margin-top:2px;">${props.locationName}</div>
              ${props.cause ? `<div style="margin-top:4px;font-size:11px;color:#b45309;font-weight:600;">Sebab: ${props.cause}</div>` : ''}
              <div style="margin-top:6px;color:#334155;line-height:1.4;">${props.details}</div>
              <div style="margin-top:6px;font-size:10px;color:#64748b;">Moda: ${props.mode}${formattedTime ? ` • ${formattedTime}` : ''}</div>
            </div>`
          )
          .addTo(map);

        if (props.targetId) {
          onSelectLocation(props.targetId);
        }
      });

      map.on('mouseenter', 'reports-pins', () => {
        if (!pickModeRef.current) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'reports-pins', () => {
        if (!pickModeRef.current) map.getCanvas().style.cursor = '';
      });

      // Map click for picking Origin A / Destination B
      map.on('click', (e) => {
        if (!pickModeRef.current) return;
        onMapPickRef.current([Number(e.lngLat.lng.toFixed(5)), Number(e.lngLat.lat.toFixed(5))]);
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update cursor when pickMode changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = pickMode ? 'crosshair' : '';
  }, [pickMode]);

  // Fly to city when cityFocus changes (only if no active routes)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || routes.length > 0) return;
    const target = CITY_CENTERS[cityFocus];
    map.flyTo({ center: target.center, zoom: target.zoom, duration: 800 });
  }, [cityFocus, routes.length]);

  // Update GeoJSON sources
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateSources = () => {
      const segSource = map.getSource('nyaris-segments') as maplibregl.GeoJSONSource | undefined;
      const routeSource = map.getSource('nyaris-routes') as maplibregl.GeoJSONSource | undefined;
      const repSource = map.getSource('nyaris-reports') as maplibregl.GeoJSONSource | undefined;
      if (!segSource || !routeSource || !repSource) return;

      const segmentFeatures = features
        .filter((f) => f.geometry.type === 'LineString')
        .map((f) => ({
          ...f,
          properties: {
            ...f.properties,
            color: getMetricColor(f.properties.status, f.properties.rate),
          },
        }));

      const routeFeatures = routes.map((r) => ({
        type: 'Feature' as const,
        id: r.id,
        properties: {
          id: r.id,
          isRecommended: r.isRecommended,
          selected: r.id === selectedRouteId,
        },
        geometry: {
          type: 'LineString' as const,
          coordinates: r.geometry,
        },
      }));

      const reportFeatures = reports
        .filter((r) => r.status === 'verified')
        .map((r) => ({
          type: 'Feature' as const,
          id: r.id,
          properties: {
            id: r.id,
            type: r.type,
            category: r.category,
            cause: r.cause,
            locationName: r.locationName,
            details: r.details,
            mode: r.mode,
            occurredAt: r.occurredAt,
            targetId: r.targetId,
          },
          geometry: {
            type: 'Point' as const,
            coordinates: r.coordinates,
          },
        }));

      segSource.setData({ type: 'FeatureCollection', features: segmentFeatures });
      routeSource.setData({ type: 'FeatureCollection', features: routeFeatures });
      repSource.setData({ type: 'FeatureCollection', features: reportFeatures });

      // Fit bounds to active routes
      if (routes.length > 0) {
        const bounds = new maplibregl.LngLatBounds();
        routes.forEach((r) => r.geometry.forEach((pt) => bounds.extend(pt)));
        map.fitBounds(bounds, {
          padding: { top: 80, bottom: 80, left: 430, right: 60 },
          duration: 750,
          maxZoom: 14,
        });
      }
    };

    if (map.isStyleLoaded()) {
      updateSources();
    } else {
      map.once('load', updateSources);
    }
  }, [features, reports, routes, selectedRouteId]);


  // Device location marker and optional camera following for active navigation.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (currentLocation) {
      if (!currentMarkerRef.current) {
        const el = document.createElement('div');
        el.className = 'relative flex h-24 w-24 items-center justify-center pointer-events-none';

        const cone = document.createElement('div');
        cone.className = 'absolute inset-0 transition-transform duration-150 ease-out';
        cone.style.background = 'conic-gradient(from -32deg at 50% 50%, rgba(18, 148, 237, 0.42) 0deg, rgba(18, 148, 237, 0.14) 32deg, rgba(18, 148, 237, 0.42) 64deg, transparent 65deg)';
        cone.style.maskImage = 'radial-gradient(circle, black 12%, transparent 62%)';
        cone.style.webkitMaskImage = 'radial-gradient(circle, black 12%, transparent 62%)';
        cone.style.display = deviceHeading !== null ? 'block' : 'none';
        if (deviceHeading !== null) {
          cone.style.transform = `rotate(${deviceHeading}deg)`;
        }
        headingConeRef.current = cone;

        const dot = document.createElement('div');
        dot.className = 'relative z-10 h-5 w-5 rounded-full border-[3px] border-white bg-[#1294ed] shadow-[0_0_0_5px_rgba(18,148,237,.22),0_3px_10px_rgba(15,23,42,.25)]';

        el.appendChild(cone);
        el.appendChild(dot);

        currentMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(currentLocation)
          .addTo(map);
      } else {
        currentMarkerRef.current.setLngLat(currentLocation);
      }

      if (navigationActive) {
        const nextPoint = activeRouteGeometry.find((point) => {
          const dx = point[0] - currentLocation[0];
          const dy = point[1] - currentLocation[1];
          return Math.hypot(dx, dy) > 0.00025;
        });
        const target = nextPoint || activeRouteGeometry[activeRouteGeometry.length - 1];
        const bearing = target
          ? (Math.atan2(target[0] - currentLocation[0], target[1] - currentLocation[1]) * 180) / Math.PI
          : map.getBearing();
        map.easeTo({
          center: currentLocation,
          zoom: Math.max(map.getZoom(), 16.2),
          pitch: 48,
          bearing,
          duration: 650,
          essential: true,
        });
      }
    } else if (currentMarkerRef.current) {
      currentMarkerRef.current.remove();
      currentMarkerRef.current = null;
      headingConeRef.current = null;
    }
  }, [currentLocation, navigationActive, activeRouteGeometry, deviceHeading]);

  useEffect(() => {
    const cone = headingConeRef.current;
    if (!cone) return;
    if (deviceHeading === null) {
      cone.style.display = 'none';
    } else {
      cone.style.display = 'block';
      cone.style.transform = `rotate(${deviceHeading}deg)`;
    }
  }, [deviceHeading]);

  // Origin (A) & Destination (B) Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (origin) {
      if (!originMarkerRef.current) {
        const el = document.createElement('div');
        el.className =
          'flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white border-2 border-white shadow-lg';
        el.textContent = 'A';
        originMarkerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat(origin)
          .addTo(map);
      } else {
        originMarkerRef.current.setLngLat(origin);
      }
    } else if (originMarkerRef.current) {
      originMarkerRef.current.remove();
      originMarkerRef.current = null;
    }

    if (destination) {
      if (!destMarkerRef.current) {
        const el = document.createElement('div');
        el.className =
          'flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-xs font-extrabold text-white border-2 border-white shadow-lg';
        el.textContent = 'B';
        destMarkerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat(destination)
          .addTo(map);
      } else {
        destMarkerRef.current.setLngLat(destination);
      }
    } else if (destMarkerRef.current) {
      destMarkerRef.current.remove();
      destMarkerRef.current = null;
    }
  }, [origin, destination]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      {/* Pick mode banner */}
      {pickMode && (
        <div className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xl">
          Klik di mana saja pada peta untuk menentukan{' '}
          <span className="text-amber-400">
            {pickMode === 'origin' ? 'Titik Asal (A)' : 'Titik Tujuan (B)'}
          </span>
        </div>
      )}

      {/* Compact Legend */}
      <div className="pointer-events-auto absolute bottom-5 right-14 z-10 hidden rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] text-slate-700 shadow-lg backdrop-blur-md sm:block">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            Kecelakaan
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
            Near Miss
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-600" />
            Bahaya Jalan
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-1.5 w-4 rounded-full bg-emerald-600" />
            Rute Rekomendasi
          </span>
        </div>
      </div>
    </div>
  );
}
