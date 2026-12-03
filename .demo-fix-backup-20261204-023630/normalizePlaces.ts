import type { Place, PlaceCategory } from '../types/place'

export interface OverpassElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

const ORIGIN = {
  latitude: 27.041,
  longitude: 88.266,
}

const ACCOMMODATION_TYPES = new Set([
  'hotel',
  'hostel',
  'guest_house',
  'guest_house',
  'motel',
  'apartment',
  'chalet',
  'alpine_hut',
  'camp_site',
  'caravan_site',
])

function distanceBetween(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const earthRadiusKm = 6371

  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function isExcludedFromExplore(tags: Record<string, string>): boolean {
  if (
    (tags.tourism && ACCOMMODATION_TYPES.has(tags.tourism)) ||
    tags.amenity === 'hotel'
  ) return true

  if (
    ['restaurant', 'cafe', 'fast_food', 'food_court', 'bar', 'pub']
      .includes(tags.amenity || '')
  ) return true

  // Individual shops are not exploration destinations.
  // Public marketplaces remain eligible.
  if (tags.shop) return true

  return false
}

function classify(tags: Record<string, string>): PlaceCategory {
  if (
    tags.tourism === 'viewpoint' ||
    tags.man_made === 'observation_tower'
  ) {
    return 'viewpoint'
  }

  if (
    tags.historic ||
    tags.heritage ||
    tags.tourism === 'memorial'
  ) {
    return 'heritage'
  }

  if (
    tags.natural ||
    tags.leisure === 'park' ||
    tags.leisure === 'garden'
  ) {
    return 'nature'
  }

  if (
    tags.tourism === 'museum' ||
    tags.tourism === 'gallery' ||
    tags.amenity === 'museum' ||
    tags.amenity === 'arts_centre'
  ) {
    return 'culture'
  }

  if (
    tags.amenity === 'restaurant' ||
    tags.amenity === 'cafe' ||
    tags.amenity === 'fast_food' ||
    tags.amenity === 'food_court'
  ) {
    return 'food'
  }

  if (tags.amenity === 'marketplace') {
    return 'culture'
  }

  if (tags.shop) {
    return 'shopping'
  }

  if (
    tags.tourism === 'attraction' ||
    tags.tourism === 'artwork' ||
    tags.tourism === 'theme_park' ||
    tags.leisure === 'attraction'
  ) {
    return 'attraction'
  }

  return 'other'
}

function makeDescription(
  tags: Record<string, string>,
  category: PlaceCategory,
): string {
  if (tags['description:en']) return tags['description:en']
  if (tags.description) return tags.description

  const descriptions: Record<PlaceCategory, string> = {
    viewpoint: 'A viewpoint offering a place to enjoy the surrounding scenery.',
    heritage: 'A historic or heritage location worth discovering.',
    nature: 'A natural place to explore and enjoy the outdoors.',
    culture: 'A cultural place offering a glimpse into local history and heritage.',
    food: 'A food spot to explore local flavours and refreshments.',
    shopping: 'A local shopping spot worth exploring.',
    attraction: 'A point of interest to discover during your exploration.',
    other: 'A place listed in OpenStreetMap. More details may be limited.',
  }

  return descriptions[category]
}

export function normalizePlaces(elements: OverpassElement[]): Place[] {
  const seen = new Set<string>()
  const places: Place[] = []

  for (const element of elements) {
    const tags = element.tags ?? {}
    const name = tags['name:en'] || tags.name

    const latitude = element.lat ?? element.center?.lat
    const longitude = element.lon ?? element.center?.lon

    if (!name?.trim()) continue
    if (latitude === undefined || longitude === undefined) continue
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue
    if (latitude < -90 || latitude > 90) continue
    if (longitude < -180 || longitude > 180) continue

    // Keep commercial listings out of the exploration feed.
    if (isExcludedFromExplore(tags)) continue

    const id = `${element.type}-${element.id}`

    if (seen.has(id)) continue
    seen.add(id)

    const category = classify(tags)

    // Keep the main feed focused on meaningful exploration.
    if (category === 'other' || category === 'food' || category === 'shopping') {
      continue
    }

    places.push({
      id,
      name: name.trim(),
      category,
      latitude,
      longitude,
      description: makeDescription(tags, category),
      distanceKm: Number(
        distanceBetween(
          ORIGIN.latitude,
          ORIGIN.longitude,
          latitude,
          longitude,
        ).toFixed(2),
      ),
      source: 'OpenStreetMap',
      sourceUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
      tags,
    })
  }

  return places
}
