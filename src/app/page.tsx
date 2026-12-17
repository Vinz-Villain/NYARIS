'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowUpDown,
  Bike,
  Car,
  CheckCircle2,
  Crosshair,
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { MapFeature } from '@/components/NyarisMap';

const NyarisMap = dynamic(
  () => import('@/components/NyarisMap').then((mod) => mod.NyarisMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-slate-200 animate-pulse flex items-center justify-center text-slate-500 text-sm">
        Memuat peta...
      </div>
    ),
  }
);
import { AggregateMetric, TrafficReport, TransportMode } from '@/lib/types';

interface GeocodeResult {
  id: string;
  label: string;
  subtitle: string;
  coordinates: [number, number];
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
  hazardHits: {
    id: string;
    type: string;
    category: string;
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

export default function HomePage() {
  const [city, setCity] = useState<'all' | 'Sidoarjo' | 'Semarang'>('Sidoarjo');
  const [hazardFilter, setHazardFilter] = useState<'all' | 'crash' | 'near_miss' | 'hazard'>('all');
  const [features, setFeatures] = useState<MapFeature[]>([]);
  const [reports, setReports] = useState<TrafficReport[]>([]);

  // Google Maps style Origin A -> Destination B state
  const [originText, setOriginText] = useState('Bundaran Waru, Sidoarjo');
  const [destText, setDestText] = useState('Alun-Alun Sidoarjo');
  const [originCoords, setOriginCoords] = useState<[number, number] | null>([112.7292, -7.3529]);
  const [destCoords, setDestCoords] = useState<[number, number] | null>([112.7176, -7.4455]);
  const [mode, setMode] = useState<TransportMode>('motor');

  const [activeSearchField, setActiveSearchField] = useState<'origin' | 'destination' | null>(null);
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [pickMode, setPickMode] = useState<'origin' | 'destination' | null>(null);

  const [routes, setRoutes] = useState<EvaluatedRoute[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routingLoading, setRoutingLoading] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<[number, number] | null>(null);
  const [navigationActive, setNavigationActive] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Load map hazards & road segments
  const fetchMapData = useCallback(async () => {
    const params = new URLSearchParams({ city: 'all', mode: 'all', type: 'all' });
    const res = await fetch(`/api/map?${params.toString()}`);
    const json = await res.json();
    setFeatures(json.features || []);
    setReports(json.reports || []);
  }, []);

  useEffect(() => {
    fetchMapData();
  }, [fetchMapData]);

  // Calculate routes A -> B
  const calculateRoutes = useCallback(
    async (orig: [number, number] | null, dest: [number, number] | null, travelMode: TransportMode) => {
      if (!orig || !dest) return;
      setRoutingLoading(true);
      try {
        const res = await fetch('/api/routes/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: orig,
            destination: dest,
            mode: travelMode,
          }),
        });
        const json = await res.json();
        const loaded: EvaluatedRoute[] = json.routes || [];
        setRoutes(loaded);
        if (loaded.length > 0) {
          setSelectedRouteId(loaded[0].id);
        }
      } finally {
        setRoutingLoading(false);
      }
    },
    []
  );

  // Initial route on load
  useEffect(() => {
    calculateRoutes(originCoords, destCoords, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Geocoding search: debounce input, cancel stale requests, and cache recent queries.
  const handleSearchInput = (field: 'origin' | 'destination', value: string) => {
    if (field === 'origin') setOriginText(value);
    else setDestText(value);
    setActiveSearchField(field);
  };

  useEffect(() => {
    if (!activeSearchField) return;
    const query = (activeSearchField === 'origin' ? originText : destText).trim();
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (query.length > 0 && query.length < 2) {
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
    }, query ? 450 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeSearchField, originText, destText]);

  const selectCurrentLocation = () => {
    if (currentLocation) {
      setOriginCoords(currentLocation);
      setOriginText('Lokasi Saya Saat Ini');
      calculateRoutes(currentLocation, destCoords, mode);
      setActiveSearchField(null);
      setSuggestions([]);
      return;
    }
    locateDevice(false);
    setActiveSearchField(null);
  };

  const selectSuggestion = (item: GeocodeResult) => {
    if (activeSearchField === 'origin') {
      setOriginText(item.label);
      setOriginCoords(item.coordinates);
      calculateRoutes(item.coordinates, destCoords, mode);
    } else if (activeSearchField === 'destination') {
      setDestText(item.label);
      setDestCoords(item.coordinates);
      calculateRoutes(originCoords, item.coordinates, mode);
    }
    setActiveSearchField(null);
    setSuggestions([]);
  };

  const handleMapPick = (coords: [number, number]) => {
    const label = `${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`;
    if (pickMode === 'origin') {
      setOriginCoords(coords);
      setOriginText(`Pin Peta (${label})`);
      calculateRoutes(coords, destCoords, mode);
    } else if (pickMode === 'destination') {
      setDestCoords(coords);
      setDestText(`Pin Peta (${label})`);
      calculateRoutes(originCoords, coords, mode);
    }
    setPickMode(null);
  };

  const handleSwap = () => {
    const nextOrigText = destText;
    const nextDestText = originText;
    const nextOrigCoords = destCoords;
    const nextDestCoords = originCoords;
    setOriginText(nextOrigText);
    setDestText(nextDestText);
    setOriginCoords(nextOrigCoords);
    setDestCoords(nextDestCoords);
    calculateRoutes(nextOrigCoords, nextDestCoords, mode);
  };

  const applyPreset = (preset: 'sidoarjo' | 'semarang') => {
    if (preset === 'sidoarjo') {
      setCity('Sidoarjo');
      setOriginText('Bundaran Waru, Sidoarjo');
      setDestText('Alun-Alun Sidoarjo');
      const o: [number, number] = [112.7292, -7.3529];
      const d: [number, number] = [112.7176, -7.4455];
      setOriginCoords(o);
      setDestCoords(d);
      calculateRoutes(o, d, mode);
    } else {
      setCity('Semarang');
      setOriginText('Politeknik Negeri Semarang (Polines)');
      setDestText('Simpang Lima Semarang');
      const o: [number, number] = [110.4342, -7.0519];
      const d: [number, number] = [110.4235, -6.9904];
      setOriginCoords(o);
      setDestCoords(d);
      calculateRoutes(o, d, mode);
    }
  };


  const stopNavigation = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setNavigationActive(false);
  };

  const locateDevice = (startNavigation = false) => {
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
        setOriginCoords(coords);
        setOriginText('Lokasi Saya Saat Ini');
        setLocationLoading(false);
        if (destCoords) calculateRoutes(coords, destCoords, mode);
        if (startNavigation) {
          setNavigationActive(true);
          if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = navigator.geolocation.watchPosition(
            (next) => setCurrentLocation([next.coords.longitude, next.coords.latitude]),
            () => setLocationError('Lokasi tidak dapat diperbarui. Periksa izin lokasi perangkat.'),
            { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
          );
        }
      },
      () => {
        setLocationLoading(false);
        setLocationError('Izin lokasi ditolak atau lokasi belum tersedia.');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
    );
  };

  useEffect(() => () => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) navigator.geolocation.clearWatch(watchIdRef.current);
  }, []);

  // Use the device position as the default origin, like a navigation app.
  useEffect(() => {
    locateDevice(false);
    // The location request is intentionally made once on the client after hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleReports = useMemo(
    () =>
      reports.filter((r) =>
        hazardFilter === 'all' ? true : r.type === hazardFilter
      ),
    [reports, hazardFilter]
  );

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  const mapRoutes = useMemo(
    () =>
      routes.map((r) => ({
        id: r.id,
        isRecommended: r.isRecommended,
        geometry: r.geometry,
      })),
    [routes]
  );

  const activeRouteGeometry = useMemo(
    () => selectedRoute?.geometry || [],
    [selectedRoute]
  );

  return (
    <div className="relative h-[calc(100dvh-57px)] sm:h-[calc(100dvh-65px)] w-full overflow-hidden">
      {/* Full-Screen Interactive Map */}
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
        navigationActive={navigationActive}
        activeRouteGeometry={activeRouteGeometry}
      />

      {/* Floating Left Panel (Desktop) / Top Search + Bottom Sheet (Mobile) */}
      <aside className="absolute inset-x-2 top-2 bottom-20 z-20 flex flex-col justify-between gap-2 pointer-events-none sm:inset-auto sm:top-3 sm:left-3 sm:bottom-3 sm:w-[390px] sm:justify-start sm:gap-3">
        {/* Search & Inputs Card */}
        <div className="pointer-events-auto rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-[0_12px_36px_rgba(15,75,130,.14)] backdrop-blur-xl">
          {/* Travel Mode Selector */}
          <div className="mb-3 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 w-full justify-between">
              {(
                [
                  { id: 'motor', label: 'Motor', icon: Bike },
                  { id: 'car', label: 'Mobil', icon: Car },
                  { id: 'pedestrian', label: 'Jalan', icon: Footprints },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id);
                      calculateRoutes(originCoords, destCoords, m.id);
                    }}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Origin A & Destination B Inputs */}
          <div className="relative space-y-2">
            {/* Origin A */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:border-[#1294ed] focus-within:bg-white">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                A
              </span>
              <input
                type="text"
                value={originText}
                onFocus={() => handleSearchInput('origin', originText)}
                onChange={(e) => handleSearchInput('origin', e.target.value)}
                placeholder="Cari lokasi asal (Titik A)..."
                className="w-full bg-transparent text-xs font-medium text-slate-900 outline-none"
              />
              <button
                type="button"
                onClick={() => setPickMode(pickMode === 'origin' ? null : 'origin')}
                title="Pilih Titik A di peta"
                className={`rounded-lg p-1.5 transition ${
                  pickMode === 'origin'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Destination B */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:border-rose-500 focus-within:bg-white">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                B
              </span>
              <input
                type="text"
                value={destText}
                onFocus={() => handleSearchInput('destination', destText)}
                onChange={(e) => handleSearchInput('destination', e.target.value)}
                placeholder="Cari tujuan (Titik B)..."
                className="w-full bg-transparent text-xs font-medium text-slate-900 outline-none"
              />
              <button
                type="button"
                onClick={() => setPickMode(pickMode === 'destination' ? null : 'destination')}
                title="Pilih Titik B di peta"
                className={`rounded-lg p-1.5 transition ${
                  pickMode === 'destination'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Swap & Search Button Row */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleSwap}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>Tukar A/B</span>
              </button>

              <button
                type="button"
                onClick={() => calculateRoutes(originCoords, destCoords, mode)}
                disabled={routingLoading || !originCoords || !destCoords}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1294ed] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#087fd3] disabled:opacity-50"
              >
                {routingLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>Cari Rute Minim Titik Rawan</span>
              </button>
            </div>

            {/* Autocomplete Dropdown */}
            {activeSearchField && (suggestions.length > 0 || searching) && (
              <div className="absolute left-0 right-0 top-[92px] z-30 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl">
                <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase text-slate-400">
                  <span>{searching ? 'Mencari lokasi...' : 'Pilih Lokasi'}</span>
                  <button
                    type="button"
                    onClick={() => setActiveSearchField(null)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {activeSearchField === 'origin' && (
                  <button
                    type="button"
                    onClick={selectCurrentLocation}
                    className="mb-1 flex w-full items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-2.5 text-left hover:bg-blue-100"
                  >
                    <Crosshair className="h-4 w-4 shrink-0 text-[#1294ed]" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1294ed]">Lokasi Saya Saat Ini</p>
                      <p className="text-[11px] text-slate-500">
                        {currentLocation ? 'Gunakan posisi perangkat sebagai titik asal' : 'Izinkan akses lokasi perangkat'}
                      </p>
                    </div>
                  </button>
                )}
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSuggestion(item)}
                    className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-100"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.label}</p>
                      <p className="truncate text-[11px] text-slate-500">{item.subtitle}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Route Comparison & Hazard Avoidance Results (Collapsible Bottom Sheet on Mobile) */}
        <div
          className={`pointer-events-auto hidden flex-col rounded-2xl border border-blue-100 bg-white/95 shadow-[0_12px_36px_rgba(15,75,130,.14)] backdrop-blur-xl transition-all sm:flex sm:flex-1 sm:overflow-y-auto sm:p-3.5 ${
            mobileSheetOpen ? 'max-h-[52vh] overflow-y-auto p-3.5' : 'p-2.5 sm:max-h-none'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileSheetOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left sm:hidden"
          >
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-[#1294ed]" />
              <span className="text-xs font-bold text-slate-900">
                {selectedRoute
                  ? `${selectedRoute.durationMin} mnt â€¢ ${selectedRoute.hazardCount} Titik Rawan`
                  : `Pilihan Rute (${routes.length})`}
              </span>
            </div>
          </button>

          <div className={`${mobileSheetOpen ? 'mt-3 block' : 'hidden sm:block'}`}>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Navigation className="h-3.5 w-3.5 text-[#1294ed]" />
                <span>Pilihan Rute ({routes.length})</span>
              </h2>
              {selectedRoute && (
                <span className="text-[11px] font-medium text-slate-500">
                  Cakupan data: {selectedRoute.coveragePercent}%
                </span>
              )}
            </div>

          {routingLoading ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#1294ed]" />
              Menghitung rute &amp; memindai titik rawan...
            </div>
          ) : (
            <div className="space-y-2.5">
              {routes.map((route) => {
                const isSelected = route.id === selectedRouteId;
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => setSelectedRouteId(route.id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? route.isRecommended
                          ? 'border-[#1294ed] bg-blue-50/70 ring-1 ring-[#1294ed]'
                          : 'border-sky-400 bg-sky-50/60 ring-1 ring-sky-400'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          route.isRecommended
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {route.isRecommended ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {route.badge}
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        {route.durationMin} mnt â€¢ {route.distanceKm} km
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs font-bold text-slate-900">{route.label}</p>

                    <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-600">
                      <span>
                        Titik Rawan: <strong>{route.hazardCount}</strong>
                      </span>
                      {route.maxRate !== null && (
                        <span>
                          Rasio Maks: <strong>{route.maxRate}/10k</strong>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => locateDevice(false)}
              disabled={locationLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-2 text-xs font-bold text-[#1294ed] hover:bg-blue-100 disabled:opacity-60"
            >
              <Crosshair className="h-3.5 w-3.5" />
              {locationLoading ? 'Mencari...' : 'Lokasi Saya'}
            </button>
            <button
              type="button"
              onClick={() => navigationActive ? stopNavigation() : locateDevice(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold text-white shadow-sm ${navigationActive ? 'bg-rose-500 hover:bg-rose-600' : 'bg-[#1294ed] hover:bg-[#087fd3]'}`}
            >
              <Navigation className="h-3.5 w-3.5" />
              {navigationActive ? 'Berhenti' : 'Mulai Navigasi'}
            </button>
          </div>
          {locationError && <p className="mt-2 rounded-lg bg-rose-50 px-2.5 py-2 text-[11px] text-rose-700">{locationError}</p>}

          {/* Selected Route Hazard Details */}
          {selectedRoute && (
            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Titik Rawan di Sepanjang Rute Terpilih
              </p>
              {selectedRoute.hazardHits.length === 0 ? (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-2.5 text-xs text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1294ed]" />
                  <span>
                    Tidak ada titik kecelakaan atau near-miss tercatat di rute ini. Tetap waspada dan patuhi rambu.
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedRoute.hazardHits.map((hit) => (
                    <div
                      key={hit.id}
                      className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-rose-900">{hit.category}</span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                          {hit.type === 'crash'
                            ? 'Kecelakaan'
                            : hit.type === 'hazard'
                              ? 'Bahaya'
                              : 'Near Miss'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-700">
                        {hit.locationName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{hit.details}</p>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
                {selectedRoute.disclaimer}
              </p>
            </div>
          )}
          </div>
        </div>
      </aside>

      {/* Compact mobile map controls, kept above the bottom navigation. */}
      <div className="fixed bottom-[6.5rem] left-3 z-30 flex flex-col gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          aria-label="Lihat pilihan rute"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-bold text-slate-700 shadow-lg shadow-slate-300/40"
        >
          <Navigation className="h-4 w-4 text-[#1294ed]" />
          <span>Lihat Rute</span>
        </button>
        {selectedRoute && (
          <button
            type="button"
            onClick={() => navigationActive ? stopNavigation() : locateDevice(true)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-white shadow-lg ${navigationActive ? 'bg-rose-500 shadow-rose-200' : 'bg-[#1294ed] shadow-blue-200'}`}
          >
            <Navigation className="h-4 w-4" />
            <span>{navigationActive ? 'Berhenti' : 'Mulai'}</span>
          </button>
        )}
      </div>

      {navigationActive && (
        <div className="fixed left-1/2 top-3 z-30 -translate-x-1/2 rounded-full bg-[#1294ed] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-blue-300/50">
          <span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-white" />
          Mode berkendara aktif
        </div>
      )}

      {/* Mobile Floating Lapor Button */}
      <Link
        href="/lapor"
        className="fixed bottom-24 right-3 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#1294ed] px-3.5 py-2.5 text-xs font-bold text-white shadow-xl shadow-blue-200 hover:bg-[#087fd3] sm:hidden"
      >
        <AlertTriangle className="h-4 w-4" />
        <span>Lapor</span>
      </Link>

      {/* Floating Top-Right Filter & Report CTA */}
      <div className="absolute top-3 right-3 z-20 hidden items-center gap-2 sm:flex">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 text-xs shadow-lg backdrop-blur-md">
          {(
            [
              { id: 'all', label: 'Semua Titik' },
              { id: 'crash', label: 'Kecelakaan' },
              { id: 'near_miss', label: 'Near Miss' },
              { id: 'hazard', label: 'Bahaya' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setHazardFilter(f.id)}
              className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                hazardFilter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <Link
          href="/lapor"
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg hover:bg-rose-700 transition"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>+ Lapor Titik Rawan</span>
        </Link>
      </div>
    </div>
  );
}
