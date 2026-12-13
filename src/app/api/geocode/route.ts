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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();

  if (!q) {
    return NextResponse.json({ results: PRESET_PLACES });
  }

  const lower = q.toLowerCase();
  const localMatches = PRESET_PLACES.filter(
    (p) =>
      p.label.toLowerCase().includes(lower) ||
      p.subtitle.toLowerCase().includes(lower)
  );

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=id&limit=5&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'NYARIS-RoadSafetyApp/1.0 (Techcomfest 2027)',
        'Accept-Language': 'id',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        place_id: number;
        display_name: string;
        lon: string;
        lat: string;
      }[];

      const remoteResults: GeocodeResult[] = data.map((item) => {
        const parts = item.display_name.split(',').map((s) => s.trim());
        return {
          id: `osm-${item.place_id}`,
          label: parts.slice(0, 2).join(', '),
          subtitle: parts.slice(2, 5).join(', '),
          coordinates: [Number(item.lon), Number(item.lat)],
        };
      });

      return NextResponse.json({
        results: [...localMatches, ...remoteResults].slice(0, 7),
      });
    }
  } catch {
    // Fallback gracefully to local presets if Nominatim times out
  }

  return NextResponse.json({ results: localMatches });
}
