'use client';

import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { Crosshair, MapPin } from 'lucide-react';

interface ReportMapPickerProps {
  value: [number, number] | null;
  onChange: (coords: [number, number]) => void;
}

const DEFAULT_CENTER: [number, number] = [112.7215, -7.405]; // Sidoarjo

export function ReportMapPicker({ value, onChange }: ReportMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const [locating, setLocating] = useState(false);

  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/bright',
      center: value || DEFAULT_CENTER,
      zoom: value ? 15 : 12.5,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl(), 'bottom-right');

    map.on('click', (e) => {
      const coords: [number, number] = [
        Number(e.lngLat.lng.toFixed(6)),
        Number(e.lngLat.lat.toFixed(6)),
      ];
      onChangeRef.current(coords);
    });

    mapRef.current = map;

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;

    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ color: '#dc2626' })
        .setLngLat(value)
        .addTo(map);
    } else {
      markerRef.current.setLngLat(value);
    }
  }, [value]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [
          Number(pos.coords.longitude.toFixed(6)),
          Number(pos.coords.latitude.toFixed(6)),
        ];
        onChangeRef.current(coords);
        mapRef.current?.flyTo({ center: coords, zoom: 16, duration: 800 });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-72">
        <div ref={containerRef} className="h-full w-full cursor-crosshair" />
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-[#1294ed] hover:text-[#1294ed] disabled:opacity-60"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {locating ? 'Mencari...' : 'Lokasi Saya'}
        </button>
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-[#1294ed]" />
          {value
            ? `Titik dipilih: ${value[1].toFixed(5)}, ${value[0].toFixed(5)}`
            : 'Klik pada peta untuk menandai lokasi kejadian'}
        </span>
      </div>
    </div>
  );
}
