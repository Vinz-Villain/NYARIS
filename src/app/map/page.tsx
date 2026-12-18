'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bike,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Footprints,
  Flag,
  Loader2,
  MapPin,
  Navigation,
  Search,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { MapFeature } from '@/components/NyarisMap';

const NyarisMap = dynamic(
  () => import('@/components/NyarisMap').then((mod) => mod.NyarisMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-200 text-sm text-slate-500 animate-pulse">
        Memuat peta...
      </div>
    ),
  }
);
import { TrafficReport, TransportMode } from '@/lib/types';

interface GeocodeResult {
  id: string;
  label: string;
  subtitle: string;
  coordinates: [number, number];
}

interface RouteInstruction {
  id: string;
  type: 'depart' | 'turn' | 'continue' | 'roundabout' | 'arrive';
  modifier?: 'left' | 'right' | 'straight' | 'uturn';
  roadName: string;
  distanceMeters: number;
  durationSeconds: number;
  coordinates: [number, number];
  instructionText: string;
}

interface EvaluatedRoute {
  id: string;
  label: string;
  isRecommended: boolean;
  badge: string;
  mode: TransportMode;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][];
  instructions: RouteInstruction[];
  routingProvider: 'osrm' | 'osm-routing' | 'fallback';
  isNavigable: boolean;
  hazardHits: {
    id: string;
    type: string;
    category: string;
    cause?: string;
    locationName: string;
    details: string;
    coordinates: [number, number];
  }[];
  hazardCount: number;
  riskScore: number;
  coveragePercent: number;
  maxRate: number | null;
  disclaimer: string;
}

type Flow = 'idle' | 'search' | 'preview';

const fallbackOrigin: [number, number] = [112.7292, -7.3529];

function distanceMeters(a: [number, number], b: [number, number]): number {
  const earthRadius = 6371000;
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const dLat = toRadians(b[1] - a[1]);
  const dLng = toRadians(b[0] - a[0]);
  const lat1 = toRadians(a[1]);
  const lat2 = toRadians(b[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadius * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export default function HomePage() {
  const city = 'Sidoarjo' as const;
  const [hazardFilter, setHazardFilter] = useState<'all' | 'crash' | 'near_miss' | 'hazard'>('all');
  const [features, setFeatures] = useState<MapFeature[]>([]);
  const [reports, setReports] = useState<TrafficReport[]>([]);

  const [flow, setFlow] = useState<Flow>('idle');
  const [originText, setOriginText] = useState('Lokasi saya');
  const [destText, setDestText] = useState('');
  const [originCoords, setOriginCoords] = useState<[number, number] | null>(fallbackOrigin);
  const [destCoords, setDestCoords] = useState<[number, number] | null>(null);
  const [mode, setMode] = useState<TransportMode>('motor');
  const [activeSearchField, setActiveSearchField] = useState<'origin' | 'destination' | null>(null);
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [pickMode, setPickMode] = useState<'origin' | 'destination' | null>(null);

  const [routes, setRoutes] = useState<EvaluatedRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routingLoading, setRoutingLoading] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [routeOptionsOpen, setRouteOptionsOpen] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [navigationActive, setNavigationActive] = useState(false);
  const [activeInstructionIndex, setActiveInstructionIndex] = useState(0);
  const [navigationComplete, setNavigationComplete] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  const fetchMapData = useCallback(async () => {
    const res = await fetch('/api/map?city=all&mode=all&type=all');
    const json = await res.json();
    setFeatures(json.features || []);
    setReports(json.reports || []);
  }, []);

  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (typeof event.webkitCompassHeading === 'number') {
        setDeviceHeading(event.webkitCompassHeading);
      } else if (typeof event.alpha === 'number') {
        setDeviceHeading((360 - event.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation as EventListener, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation as EventListener, true);
    };
  }, []);

  useEffect(() => {
    // Load once, then refresh so reports submitted by other users appear without a manual reload.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchMapData();
    const refreshTimer = window.setInterval(() => {
      void fetchMapData();
    }, 15000);
    return () => window.clearInterval(refreshTimer);
  }, [fetchMapData]);

  const calculateRoutes = useCallback(
    async (orig: [number, number] | null, dest: [number, number] | null, travelMode: TransportMode) => {
      if (!orig || !dest) return;
      setRoutingLoading(true);
      setFlow('preview');
      try {
        const res = await fetch('/api/routes/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ origin: orig, destination: dest, mode: travelMode }),
        });
        const json = await res.json();
        const loaded: EvaluatedRoute[] = json.routes || [];
        setRoutes(loaded);
        setSelectedRouteId(loaded[0]?.id || null);
      } catch {
        setRoutes([]);
        setSelectedRouteId(null);
      } finally {
        setRoutingLoading(false);
      }
    },
    []
  );

  const locateDevice = useCallback(
    (startNavigation = false) => {
      if (!('geolocation' in navigator)) {
        setLocationError('Perangkat ini tidak mendukung lokasi saat ini.');
        return;
      }
      setLocationLoading(true);
      setLocationError(null);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: [number, number] = [position.coords.longitude, position.coords.latitude];
          setCurrentLocation(coords);
          if (typeof position.coords.heading === 'number' && !Number.isNaN(position.coords.heading)) {
            setDeviceHeading(position.coords.heading);
          }
          setOriginCoords(coords);
          setOriginText('Lokasi saya');
          setLocationLoading(false);
          if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = navigator.geolocation.watchPosition(
            (next) => {
              setCurrentLocation([next.coords.longitude, next.coords.latitude]);
              if (typeof next.coords.heading === 'number' && !Number.isNaN(next.coords.heading)) {
                setDeviceHeading(next.coords.heading);
              }
            },
            () => setLocationError('Lokasi tidak dapat diperbarui. Periksa izin lokasi perangkat.'),
            { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
          );
          if (startNavigation && destCoords && selectedRoute?.isNavigable) {
            setNavigationComplete(false);
            setActiveInstructionIndex(0);
            setSheetExpanded(false);
            setRouteOptionsOpen(false);
            setNavigationActive(true);
          }
        },
        () => {
          setLocationLoading(false);
          setLocationError('Izin lokasi ditolak atau lokasi belum tersedia.');
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
      );
    },
    [destCoords, selectedRoute]
  );

  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (typeof event.webkitCompassHeading === 'number') {
        setDeviceHeading(event.webkitCompassHeading);
      } else if (typeof event.alpha === 'number') {
        setDeviceHeading((360 - event.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation as EventListener, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation as EventListener, true);
    };
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void locateDevice(false);
    // Location synchronization is intentionally performed once after hydration.
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchIdRef.current);
    };
    // Location is intentionally requested once after hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeSearchField) return;
    const query = (activeSearchField === 'origin' ? originText : destText).trim();
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (query.length > 0 && query.length < 2) {
        setSuggestions([]);
        return;
      }
      if (!query) {
        setSuggestions([]);
        return;
      }
      const cacheKey = `nyaris-geocode:${query.toLowerCase()}`;
      const cached = window.sessionStorage.getItem(cacheKey);
      if (cached) {
        setSuggestions(JSON.parse(cached));
        return;
      }
      setSearching(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const json = await res.json();
        const results = json.results || [];
        window.sessionStorage.setItem(cacheKey, JSON.stringify(results));
        setSuggestions(results);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, query ? 350 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeSearchField, originText, destText]);

  const openSearch = () => {
    setFlow('search');
    setActiveSearchField('destination');
    setSuggestions([]);
  };

  const closeSearch = () => {
    setActiveSearchField(null);
    setSuggestions([]);
    setFlow(destCoords ? 'preview' : 'idle');
  };

  const selectCurrentLocation = () => {
    if (currentLocation) {
      setOriginCoords(currentLocation);
      setOriginText('Lokasi saya');
      setActiveSearchField('destination');
      return;
    }
    locateDevice(false);
  };

  const selectSuggestion = (item: GeocodeResult) => {
    if (activeSearchField === 'origin') {
      setOriginText(item.label);
      setOriginCoords(item.coordinates);
      setActiveSearchField('destination');
      return;
    }
    setDestText(item.label);
    setDestCoords(item.coordinates);
    setActiveSearchField(null);
    setSuggestions([]);
    calculateRoutes(originCoords, item.coordinates, mode);
  };

  const handleMapPick = (coords: [number, number]) => {
    const label = `Pin peta (${coords[1].toFixed(4)}, ${coords[0].toFixed(4)})`;
    if (pickMode === 'origin') {
      setOriginCoords(coords);
      setOriginText(label);
      setPickMode(null);
      setActiveSearchField('destination');
      return;
    }
    setDestCoords(coords);
    setDestText(label);
    setPickMode(null);
    calculateRoutes(originCoords, coords, mode);
  };

  const stopNavigation = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setNavigationActive(false);
    setNavigationComplete(false);
    setActiveInstructionIndex(0);
  };

  useEffect(() => {
    if (!navigationActive || !currentLocation || !selectedRoute?.instructions?.length || navigationComplete) return;
    const instruction = selectedRoute.instructions[activeInstructionIndex];
    if (!instruction) return;
    const distanceToManeuver = distanceMeters(currentLocation, instruction.coordinates);
    const isLastInstruction = activeInstructionIndex >= selectedRoute.instructions.length - 1;
    if (distanceToManeuver <= (isLastInstruction ? 45 : 35)) {
      if (isLastInstruction || instruction.type === 'arrive') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setNavigationComplete(true);
        return;
      }
      setActiveInstructionIndex((index) => Math.min(index + 1, selectedRoute.instructions.length - 1));
    }
  }, [activeInstructionIndex, currentLocation, navigationActive, navigationComplete, selectedRoute]);

  const visibleReports = useMemo(
    () => reports.filter((r) => hazardFilter === 'all' || r.type === hazardFilter),
    [reports, hazardFilter]
  );
  const mapRoutes = useMemo(
    () => routes.map((r) => ({ id: r.id, isRecommended: r.isRecommended, geometry: r.geometry })),
    [routes]
  );

  const routeSummary = selectedRoute
    ? `${selectedRoute.durationMin} mnt • ${selectedRoute.distanceKm} km`
    : 'Pilih tujuan untuk melihat rute';
  const activeInstruction = selectedRoute?.instructions?.[activeInstructionIndex] || null;
  const remainingInstructions = selectedRoute?.instructions?.slice(activeInstructionIndex) || [];
  const remainingDistanceKm = remainingInstructions.reduce((total, instruction) => total + instruction.distanceMeters, 0) / 1000;
  const remainingDurationMin = Math.max(1, Math.round(remainingInstructions.reduce((total, instruction) => total + instruction.durationSeconds, 0) / 60));

  return (
    <div className="relative h-[calc(100dvh-57px)] w-full overflow-hidden sm:h-[calc(100dvh-65px)]">
      <NyarisMap
        features={features}
        reports={visibleReports}
        cityFocus={city}
        routes={mapRoutes}
        selectedRouteId={selectedRouteId}
        origin={originCoords}
        destination={destCoords}
        pickMode={pickMode}
        onMapPick={handleMapPick}
        onSelectLocation={() => {}}
        currentLocation={currentLocation}
        deviceHeading={deviceHeading}
        navigationActive={navigationActive}
        activeRouteGeometry={selectedRoute?.geometry || []}
      />

      {navigationActive && (
        <div className="absolute inset-x-3 top-3 z-40 sm:left-4 sm:right-auto sm:w-[420px]">
          <div className="rounded-3xl border border-slate-200 bg-white shadow-[0_12px_36px_rgba(15,23,42,.22)]">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#087f92] text-white">
                {navigationComplete ? <Flag className="h-5 w-5" /> : activeInstruction?.modifier === 'left' ? <ArrowLeft className="h-6 w-6" /> : activeInstruction?.modifier === 'right' ? <ArrowRight className="h-6 w-6" /> : activeInstruction?.type === 'roundabout' ? <RotateCcw className="h-6 w-6" /> : <ArrowUp className="h-6 w-6" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#087f92]">{navigationComplete ? 'Tujuan tercapai' : 'Instruksi berikutnya'}</p>
                <p className="mt-0.5 text-lg font-extrabold leading-tight text-slate-950">{navigationComplete ? 'Anda telah tiba' : activeInstruction?.instructionText || 'Mengikuti rute NYARIS'}</p>
                {!navigationComplete && activeInstruction && <p className="mt-0.5 truncate text-xs text-slate-500">{activeInstruction.distanceMeters >= 1000 ? `${(activeInstruction.distanceMeters / 1000).toFixed(1)} km` : `${activeInstruction.distanceMeters} m`} - {activeInstruction.roadName}</p>}
              </div>
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#087f92]" />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3 text-xs text-slate-600">
                <span><strong className="block text-base text-slate-900">{remainingDurationMin} mnt</strong>tersisa</span>
                <span><strong className="block text-base text-slate-900">{remainingDistanceKm.toFixed(1)} km</strong>jarak</span>
              </div>
              <button type="button" onClick={stopNavigation} className="rounded-full bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700">Berhenti</button>
            </div>
          </div>
        </div>
      )}

      {/* Google Maps-like top search surface */}
      <div className="absolute inset-x-3 top-3 z-30 sm:left-4 sm:right-auto sm:w-[420px]">
        {flow === 'idle' && !navigationActive && (
          <button
            type="button"
            onClick={openSearch}
            className="flex w-full items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-3.5 text-left shadow-[0_5px_20px_rgba(15,23,42,.18)] transition hover:shadow-xl"
          >
            <Search className="h-5 w-5 text-slate-500" />
            <span className="flex-1 text-base font-medium text-slate-500">Telusuri tujuan di sini</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#087f92] text-sm font-bold text-white">N</span>
          </button>
        )}

        {flow === 'search' && (
          <div className="rounded-3xl bg-white p-3 shadow-[0_12px_36px_rgba(15,23,42,.2)]">
            <div className="mb-2 flex items-center gap-2">
              <button type="button" onClick={closeSearch} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup pencarian">
                <X className="h-5 w-5" />
              </button>
              <div className="flex-1 text-sm font-bold text-slate-900">Cari rute NYARIS</div>
              <button type="button" onClick={() => setPickMode('destination')} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Pilih tujuan di peta">
                <Crosshair className="h-5 w-5" />
              </button>
            </div>

            <div className="relative space-y-2 pl-8">
              <div className="absolute bottom-4 left-3 top-4 w-px bg-slate-300" />
              <div className="absolute left-[7px] top-4 h-3 w-3 rounded-full border-2 border-white bg-[#087f92] ring-1 ring-[#087f92]" />
              <div className="absolute bottom-4 left-[7px] h-3 w-3 rounded-full border-2 border-white bg-rose-500 ring-1 ring-rose-500" />

              <button
                type="button"
                onClick={() => {
                  setActiveSearchField('origin');
                  setSuggestions([]);
                }}
                className="flex w-full items-center gap-2 rounded-xl bg-slate-50 px-3 py-3 text-left hover:bg-slate-100"
              >
                <span className="min-w-0 flex-1 truncate text-sm text-slate-700">{originText}</span>
                <span className="text-xs text-slate-400">Lokasi awal</span>
              </button>
              <div className="flex items-center gap-2 rounded-xl border-2 border-[#087f92] bg-white px-3 py-2.5">
                <input
                  autoFocus
                  type="text"
                  value={destText}
                  onFocus={() => setActiveSearchField('destination')}
                  onChange={(event) => {
                    setDestText(event.target.value);
                    setActiveSearchField('destination');
                  }}
                  placeholder="Mau ke mana?"
                  className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none"
                />
                {searching ? <Loader2 className="h-4 w-4 animate-spin text-[#087f92]" /> : <Search className="h-4 w-4 text-slate-400" />}
              </div>

              {activeSearchField === 'origin' && (
                <button type="button" onClick={selectCurrentLocation} className="flex w-full items-center gap-3 rounded-xl bg-blue-50 px-3 py-3 text-left text-sm font-semibold text-[#087f92]">
                  <Crosshair className="h-4 w-4" />
                  Gunakan lokasi saya saat ini
                </button>
              )}

              {(activeSearchField === 'destination' || activeSearchField === 'origin') && (suggestions.length > 0 || searching) && (
                <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-inner">
                  {searching && <div className="px-3 py-3 text-xs text-slate-500">Mencari lokasi...</div>}
                  {suggestions.map((item) => (
                    <button key={item.id} type="button" onClick={() => selectSuggestion(item)} className="flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-100">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-900">{item.label}</span>
                        <span className="block truncate text-xs text-slate-500">{item.subtitle}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {flow === 'preview' && !navigationActive && !sheetExpanded && (
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-[0_5px_20px_rgba(15,23,42,.18)]">
            <button type="button" onClick={openSearch} className="flex min-w-0 flex-1 items-center gap-2 text-left">
              <Search className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="truncate text-sm font-medium text-slate-800">{destText || 'Pilih tujuan'}</span>
            </button>
            <button type="button" onClick={() => setSheetExpanded((value) => !value)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Buka pilihan rute">
              {sheetExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Map controls and NYARIS actions */}
      <div className="absolute bottom-[6.5rem] right-3 z-20 flex flex-col items-end gap-2 sm:bottom-5 sm:right-5">
        <button type="button" onClick={() => locateDevice(false)} disabled={locationLoading} className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#087f92] shadow-lg hover:bg-slate-50 disabled:opacity-60" aria-label="Lokasi saya">
          {locationLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Crosshair className="h-5 w-5" />}
        </button>
        <Link href="/lapor" className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg hover:bg-rose-700" aria-label="Lapor titik rawan">
          <AlertTriangle className="h-5 w-5" />
        </Link>
      </div>

      {/* Route preview bottom sheet */}
      {flow === 'preview' && !navigationActive && (
        <section className={`absolute inset-x-0 bottom-0 z-20 flex max-h-[calc(100dvh-7rem-env(safe-area-inset-bottom))] flex-col rounded-t-[28px] border-t border-slate-200 bg-white shadow-[0_-12px_35px_rgba(15,23,42,.18)] transition-all sm:inset-x-4 sm:bottom-4 sm:max-h-[72dvh] sm:max-w-[520px] sm:rounded-3xl sm:border ${sheetExpanded ? 'h-[calc(100dvh-8rem-env(safe-area-inset-bottom))]' : 'h-auto'}`}>
          <button type="button" onClick={() => setSheetExpanded((value) => !value)} className="flex w-full justify-center pt-2 sm:hidden" aria-label="Perluas detail rute">
            <span className="h-1.5 w-12 rounded-full bg-slate-300" />
          </button>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-3 sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Rute terbaik NYARIS</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-950">{routingLoading ? 'Menghitung rute...' : routeSummary}</h2>
                <p className="mt-1 truncate text-sm text-slate-500">{originText} -&gt; {destText || 'Tujuan'}</p>
              </div>
              <button type="button" onClick={() => setFlow('idle')} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Tutup preview rute">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
              {([
                { id: 'motor', label: 'Motor', icon: Bike },
                { id: 'car', label: 'Mobil', icon: Car },
                { id: 'pedestrian', label: 'Jalan kaki', icon: Footprints },
              ] as const).map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button key={item.id} type="button" onClick={() => { setMode(item.id); calculateRoutes(originCoords, destCoords, item.id); }} className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold ${active ? 'bg-[#087f92] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                    <Icon className="h-4 w-4" /> {item.label}
                  </button>
                );
              })}
            </div>

            {routingLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin text-[#087f92]" /> Memindai rute dan titik rawan...</div>
            ) : selectedRoute ? (
              <>
                <div className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-emerald-900">{selectedRoute.isRecommended ? 'Rekomendasi aman NYARIS' : selectedRoute.label}</p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-800">{selectedRoute.hazardCount === 0 ? 'Tidak ada titik rawan terverifikasi di sepanjang rute ini.' : `${selectedRoute.hazardCount} titik rawan terdeteksi. NYARIS memilih rute dengan risiko terendah.`}</p>
                    </div>
                  </div>
                </div>

                {routeOptionsOpen && (
                  <div className="mb-3 rounded-2xl border border-cyan-200 bg-cyan-50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-900">Pilihan rute</p>
                      <button type="button" onClick={() => setRouteOptionsOpen(false)} className="rounded-full p-1 text-slate-500 hover:bg-white" aria-label="Tutup pilihan rute">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {routes.length === 0 ? (
                      <p className="text-xs text-slate-500">Belum ada pilihan rute tersedia.</p>
                    ) : (
                      <div className="space-y-2">
                        {routes.map((route, index) => {
                          const active = route.id === selectedRouteId;
                          return (
                            <button
                              key={route.id}
                              type="button"
                              onClick={() => setSelectedRouteId(route.id)}
                              className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition-colors ${active ? 'border-[#087f92] bg-white shadow-sm' : 'border-transparent bg-white/75 hover:bg-white'}`}
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-900">
                                  Pilihan {index + 1}: {route.label}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  {route.distanceKm} km • {route.hazardCount} titik rawan
                                </p>
                              </div>
                              <span className={`ml-3 shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${active ? 'bg-[#087f92] text-white' : 'bg-slate-100 text-slate-700'}`}>
                                {route.durationMin} mnt
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {sheetExpanded && routes.length > 1 && (
                  <div className="mb-3 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Pilihan rute lain</p>
                    {routes.map((route) => (
                      <button key={route.id} type="button" onClick={() => setSelectedRouteId(route.id)} className={`flex w-full items-center justify-between rounded-xl border p-3 text-left ${route.id === selectedRouteId ? 'border-[#087f92] bg-cyan-50' : 'border-slate-200 bg-white'}`}>
                        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{route.label}</span><span className="text-xs text-slate-500">{route.hazardCount} titik rawan • cakupan {route.coveragePercent}%</span></span>
                        <span className="ml-3 shrink-0 text-sm font-bold text-slate-900">{route.durationMin} mnt</span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedRoute.hazardHits.length > 0 && (
                  <div className="mb-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Insight Risiko Jalur</p>
                    <div className="mt-1.5 space-y-1.5">
                      {selectedRoute.hazardHits.slice(0, 3).map((hit) => (
                        <p key={hit.id} className="text-xs leading-relaxed text-amber-950">
                          Jika melewati jalur ini ({hit.locationName}), berisiko terjadi{' '}
                          <span className="font-bold">{hit.category}</span>
                          {hit.cause ? (
                            <>
                              {' '}yang disebabkan oleh <span className="font-bold">{hit.cause}</span>
                            </>
                          ) : null}
                          .
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {sheetExpanded && (
                  <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Titik rawan di rute</p><span className="text-xs text-slate-500">Cakupan {selectedRoute.coveragePercent}%</span></div>
                    {selectedRoute.hazardHits.length === 0 ? <div className="flex items-center gap-2 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Tidak ada laporan kecelakaan atau near miss.</div> : <div className="space-y-2">{selectedRoute.hazardHits.map((hit) => <div key={hit.id} className="rounded-xl bg-white p-2.5 text-xs"><p className="font-bold text-rose-800">{hit.category}</p>{hit.cause && <p className="text-amber-700 font-semibold">Sebab: {hit.cause}</p>}<p className="text-slate-600">{hit.locationName} • {hit.details}</p></div>)}</div>}
                  </div>
                )}

                <div className="sticky bottom-0 z-10 -mx-4 mt-2 flex gap-2 bg-white px-4 pb-1 pt-3 sm:-mx-5 sm:px-5">
                  <button type="button" onClick={() => setRouteOptionsOpen((value) => !value)} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-slate-600 hover:bg-slate-50 ${routeOptionsOpen ? 'border-[#087f92] bg-cyan-50 text-[#087f92]' : 'border-slate-200'}`} aria-label="Opsi rute dan keselamatan"><SlidersHorizontal className="h-5 w-5" /></button>
                  <button type="button" onClick={() => {
                    if (navigationActive) {
                      stopNavigation();
                    } else if (!selectedRoute?.isNavigable) {
                      setLocationError('Navigasi belum tersedia karena rute jalan nyata belum berhasil diperoleh.');
                    } else {
                      locateDevice(true);
                    }
                  }} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-bold text-white ${navigationActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#087f92] hover:bg-[#056b7b]'}`}><Navigation className="h-5 w-5" />{navigationActive ? 'Berhenti' : selectedRoute?.isNavigable ? 'Mulai' : 'Rute belum siap'}</button>
                  <button type="button" onClick={() => navigator.share?.({ title: 'Rute NYARIS', text: `${originText} menuju ${destText}` })} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Bagikan rute"><Share2 className="h-5 w-5" /></button>
                </div>
                {locationError && <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{locationError}</p>}
              </>
            ) : (
              <div className="rounded-2xl bg-slate-50 px-3 py-5 text-center text-sm text-slate-500">Tujuan belum tersedia. Cari lokasi untuk melihat preview rute.</div>
            )}
          </div>
        </section>
      )}

      {/* Desktop filters remain available but no longer dominate the route flow. */}
      <div className="absolute right-4 top-4 z-20 hidden items-center gap-2 lg:flex">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 text-xs shadow-lg backdrop-blur-md">
          {([
            { id: 'all', label: 'Semua' },
            { id: 'crash', label: 'Kecelakaan' },
            { id: 'near_miss', label: 'Near miss' },
            { id: 'hazard', label: 'Bahaya' },
          ] as const).map((filter) => <button key={filter.id} type="button" onClick={() => setHazardFilter(filter.id)} className={`rounded-lg px-2.5 py-1.5 font-semibold ${hazardFilter === filter.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{filter.label}</button>)}
        </div>
      </div>

      {pickMode && <div className="absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xl">Klik peta untuk memilih {pickMode === 'origin' ? 'lokasi awal' : 'tujuan'}</div>}
    </div>
  );
}
