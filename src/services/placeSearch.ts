import type { Place } from '../types/place'

const PHOTON_ENDPOINT = 'https://photon.komoot.io/api/'

const ORIGIN = { latitude: 27.041, longitude: 88.266 }

interface PhotonFeature {
  geometry: {
    coordinates: [number, number]
  }
  properties: {
    osm_id?: number
    osm_type?: string
    name?: string
    street?: string
    city?: string
    district?: string
    state?: string
    country?: string
    type?: string
    osm_key?: string
    osm_value?: string
  }
}

interface PhotonResponse {
  features?: PhotonFeature[]
}

function distanceKm(lat: number, lon: number) {
  const rad = (value: number) => (value * Math.PI) / 180
  const dLat = rad(lat - ORIGIN.latitude)
  const dLon = rad(lon - ORIGIN.longitude)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(ORIGIN.latitude)) *
      Math.cos(rad(lat)) *
      Math.sin(dLon / 2) ** 2

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const trimmed = query.trim()

  if (trimmed.length < 2) {
    throw new Error('Enter at least two characters to search.')
  }

  const params = new URLSearchParams({
    q: trimmed,
    limit: '10',
    lat: String(ORIGIN.latitude),
    lon: String(ORIGIN.longitude),
    lang: 'en',
  })

  const response = await fetch(`${PHOTON_ENDPOINT}?${params}`, {
    signal: AbortSignal.timeout(15000),
  })

  if (!response.ok) {
    throw new Error(`Place search failed (HTTP ${response.status}).`)
  }

  const data = (await response.json()) as PhotonResponse

  return (data.features ?? [])
    .filter(feature => {
      const [lon, lat] = feature.geometry.coordinates
      return Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        lat >= -90 && lat <= 90 &&
        lon >= -180 && lon <= 180
    })
    .map(feature => {
      const [longitude, latitude] = feature.geometry.coordinates
      const p = feature.properties
      const name = p.name || p.street || 'Unnamed location'

      const address = [
        p.street,
        p.city || p.district,
        p.state,
        p.country,
      ].filter(Boolean).join(', ')

      const osmType = p.osm_type?.toUpperCase()
      const osmPrefix =
        osmType === 'W' ? 'way' :
        osmType === 'R' ? 'relation' : 'node'

      const sourceUrl = p.osm_id
        ? `https://www.openstreetmap.org/${osmPrefix}/${p.osm_id}`
        : `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`

      return {
        id: p.osm_id
          ? `search-${osmPrefix}-${p.osm_id}`
          : `search-${latitude}-${longitude}`,
        name,
        category: 'other' as const,
        latitude,
        longitude,
        description: address || 'Location found through OpenStreetMap.',
        distanceKm: Number(distanceKm(latitude, longitude).toFixed(1)),
        source: 'OpenStreetMap' as const,
        sourceUrl,
        tags: {
          type: p.type || '',
          osm_key: p.osm_key || '',
          osm_value: p.osm_value || '',
        },
      }
    })
}
