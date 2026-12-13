import { NextRequest, NextResponse } from 'next/server';

export interface GeocodeResult {
  id: string;
  label: string;
  subtitle: string;
  coordinates: [number, number]; // [lng, lat]
  isPreset?: boolean;
}

const PRESET_PLACES: GeocodeResult[] = [
  {
    id: 'preset-waru',
    label: 'Bundaran Waru, Sidoarjo',
    subtitle: 'Gerbang Utara Sidoarjo – Surabaya',
    coordinates: [112.7292, -7.3529],
    isPreset: true,
  },
  {
    id: 'preset-gedangan',
    label: 'Pasar Gedangan, Sidoarjo',
    subtitle: 'Jl. Raya Gedangan, Kab. Sidoarjo',
    coordinates: [112.7255, -7.3905],
    isPreset: true,
  },
  {
    id: 'preset-alun-sda',
    label: 'Alun-Alun Sidoarjo',
    subtitle: 'Jl. Ahmad Yani, Pusat Kota Sidoarjo',
    coordinates: [112.7176, -7.4455],
    isPreset: true,
  },
  {
    id: 'preset-diponegoro',
    label: 'Jl. Diponegoro, Sidoarjo',
    subtitle: 'Sidoarjo Kota (Sisi Barat)',
    coordinates: [112.715, -7.4463],
    isPreset: true,
  },
  {
    id: 'preset-polines',
    label: 'Politeknik Negeri Semarang (Polines)',
    subtitle: 'Jl. Prof. H. Soedarto, Tembalang, Semarang',
    coordinates: [110.4342, -7.0519],
    isPreset: true,
  },
  {
    id: 'preset-simpanglima',
    label: 'Simpang Lima Semarang',
    subtitle: 'Jl. Pandanaran, Pusat Kota Semarang',
    coordinates: [110.4235, -6.9904],
    isPreset: true,
  },
];

async function fetchJson<T>(url: string, headers: HeadersInit = {}) {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Geocoder returned ${response.status}`);
  return (await response.json()) as T;
}

function uniqueResults(results: GeocodeResult[]) {
  const seen = new Set<string>();
  return results.filter((result) => {
    const key = `${result.coordinates[0].toFixed(4)},${result.coordinates[1].toFixed(4)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();

  if (!q) return NextResponse.json({ results: PRESET_PLACES });
  if (q.length < 2) return NextResponse.json({ results: [] });

  const lower = q.toLowerCase();
  const localMatches = PRESET_PLACES.filter(
    (place) => `${place.label} ${place.subtitle}`.toLowerCase().includes(lower)
  );

  const photonResults: GeocodeResult[] = [];
  try {
    const photon = await fetchJson<{
      features?: {
        properties?: { osm_id?: number; name?: string; street?: string; city?: string; state?: string; country?: string };
        geometry?: { coordinates?: [number, number] };
      }[];
    }>(`https://photon.komoot.io/api/?q=${encodeURIComponent(`${q}, Indonesia`)}&lang=id&limit=10`);

    for (const feature of photon.features || []) {
      const coordinates = feature.geometry?.coordinates;
      const properties = feature.properties || {};
      if (!coordinates || coordinates.length !== 2) continue;
      const parts = [properties.name, properties.street, properties.city, properties.state]
        .filter(Boolean)
        .map(String);
      if (parts.length === 0) continue;
      photonResults.push({
        id: `photon-${properties.osm_id || `${coordinates[0]}-${coordinates[1]}`}`,
        label: parts.slice(0, 2).join(', '),
        subtitle: parts.slice(2).join(', ') || 'Indonesia',
        coordinates,
      });
    }
  } catch {
    // Nominatim below remains the fallback when Photon is unavailable.
  }

  const nominatimResults: GeocodeResult[] = [];
  try {
    const data = await fetchJson<{
      place_id: number;
      display_name: string;
      lon: string;
      lat: string;
    }[]>(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&limit=10&addressdetails=1&dedupe=1&q=${encodeURIComponent(q)}`, {
      'User-Agent': 'NYARIS-RoadSafetyApp/1.0 (location search for competition demo)',
      'Accept-Language': 'id,en',
    });

    for (const item of data) {
      const parts = item.display_name.split(',').map((part) => part.trim()).filter(Boolean);
      nominatimResults.push({
        id: `osm-${item.place_id}`,
        label: parts.slice(0, 3).join(', '),
        subtitle: parts.slice(3, 7).join(', ') || 'Indonesia',
        coordinates: [Number(item.lon), Number(item.lat)],
      });
    }
  } catch {
    // Return any local or Photon result instead of failing the search.
  }

  return NextResponse.json({
    results: uniqueResults([...localMatches, ...photonResults, ...nominatimResults]).slice(0, 12),
  });
}
