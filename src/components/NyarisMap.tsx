'use client';

import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { AggregateMetric, TrafficReport } from '@/lib/types';

interface MapFeature {
  type: 'Feature';
  id: string;
  properties: AggregateMetric;
  geometry:
    | { type: 'LineString'; coordinates: [number, number][] }
    | { type: 'Point'; coordinates: [number, number] };
}

interface NyarisMapProps {
  features: MapFeature[];
  reports: TrafficReport[];
  cityFocus: 'all' | 'Sidoarjo' | 'Semarang';
  selectedLocationId: string | null;
  onSelectLocation: (id: string) => void;
}

const CITY_CENTERS: Record<'all' | 'Sidoarjo' | 'Semarang', { center: [number, number]; zoom: number }> = {
  Sidoarjo: { center: [112.7215, -7.405], zoom: 11.8 },
  Semarang: { center: [110.427, -7.022], zoom: 12.2 },
  all: { center: [111.6, -7.22], zoom: 7.4 },
};

function getMetricColor(status: string, rate: number | null): string {
  if (status === 'UNKNOWN' || rate === null) return '#64748b'; // slate-500 (abu-abu netral)
  if (rate >= 0.8) return '#ef4444'; // red-500
  if (rate >= 0.3) return '#f59e0b'; // amber-500
  return '#10b981'; // emerald-500
}

export function NyarisMap({
  features,
  reports,
  cityFocus,
  selectedLocationId,
  onSelectLocation,
}: NyarisMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initial = CITY_CENTERS[cityFocus];
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          carto: {
            type: 'raster',
            tiles: ['https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
          },
        },
        layers: [
          {
            id: 'carto-base',
            type: 'raster',
            source: 'carto',
          },
        ],
      },
      center: initial.center,
      zoom: initial.zoom,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    map.on('load', () => {
      map.addSource('nyaris-segments', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addSource('nyaris-intersections', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addSource('nyaris-reports', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'segments-casing',
        type: 'line',
        source: 'nyaris-segments',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#020617',
          'line-width': 10,
          'line-opacity': 0.75,
        },
      });

      map.addLayer({
        id: 'segments-line',
        type: 'line',
        source: 'nyaris-segments',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['case', ['==', ['get', 'selected'], true], 8, 5.5],
          'line-opacity': 0.95,
        },
      });

      map.addLayer({
        id: 'intersections-circle',
        type: 'circle',
        source: 'nyaris-intersections',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], true], 12, 9],
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'reports-pins',
        type: 'circle',
        source: 'nyaris-reports',
        paint: {
          'circle-radius': 4.5,
          'circle-color': [
            'match',
            ['get', 'type'],
            'crash',
            '#f43f5e',
            'hazard',
            '#eab308',
            '#38bdf8',
          ],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#0f172a',
        },
      });

      const handleFeatureClick = (e: maplibregl.MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat?.properties?.targetId) return;
        onSelectLocation(feat.properties.targetId as string);
      };

      map.on('click', 'segments-line', handleFeatureClick);
      map.on('click', 'intersections-circle', handleFeatureClick);

      map.on('mouseenter', 'segments-line', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'segments-line', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('mouseenter', 'intersections-circle', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'intersections-circle', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const target = CITY_CENTERS[cityFocus];
    map.flyTo({ center: target.center, zoom: target.zoom, duration: 900 });
  }, [cityFocus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateSources = () => {
      const segSource = map.getSource('nyaris-segments') as maplibregl.GeoJSONSource | undefined;
      const intSource = map.getSource('nyaris-intersections') as maplibregl.GeoJSONSource | undefined;
      const repSource = map.getSource('nyaris-reports') as maplibregl.GeoJSONSource | undefined;

      if (!segSource || !intSource || !repSource) return;

      const segmentFeatures = features
        .filter((f) => f.geometry.type === 'LineString')
        .map((f) => ({
          ...f,
          properties: {
            ...f.properties,
            color: getMetricColor(f.properties.status, f.properties.rate),
            selected: f.properties.targetId === selectedLocationId,
          },
        }));

      const intersectionFeatures = features
        .filter((f) => f.geometry.type === 'Point')
        .map((f) => ({
          ...f,
          properties: {
            ...f.properties,
            color: getMetricColor(f.properties.status, f.properties.rate),
            selected: f.properties.targetId === selectedLocationId,
          },
        }));

      const reportFeatures = reports.map((r) => ({
        type: 'Feature' as const,
        id: r.id,
        properties: {
          id: r.id,
          type: r.type,
          targetId: r.targetId,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: r.coordinates,
        },
      }));

      segSource.setData({ type: 'FeatureCollection', features: segmentFeatures });
      intSource.setData({ type: 'FeatureCollection', features: intersectionFeatures });
      repSource.setData({ type: 'FeatureCollection', features: reportFeatures });
    };

    if (map.isStyleLoaded()) {
      updateSources();
    } else {
      map.once('load', updateSources);
    }
  }, [features, reports, selectedLocationId]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      <div ref={containerRef} className="h-full w-full min-h-[440px]" />

      {/* Map Legend */}
      <div className="pointer-events-auto absolute bottom-4 left-4 z-10 rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 text-xs backdrop-blur-md shadow-xl">
        <p className="mb-2 font-semibold text-slate-200">Rasio Paparan (per 10.000 lintasan)</p>
        <div className="space-y-1.5 text-slate-300">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-5 rounded-full bg-red-500" />
            <span>Tinggi (&ge; 0.80)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-5 rounded-full bg-amber-500" />
            <span>Sedang (0.30 – 0.79)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-5 rounded-full bg-emerald-500" />
            <span>Rendah (&lt; 0.30)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-5 rounded-full bg-slate-500" />
            <span>UNKNOWN (Data paparan kurang)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
