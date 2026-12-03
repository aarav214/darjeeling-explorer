export type PlaceCategory =
  | 'viewpoint'
  | 'heritage'
  | 'nature'
  | 'culture'
  | 'food'
  | 'shopping'
  | 'attraction'
  | 'other'

export interface Place {
  id: string
  name: string
  category: PlaceCategory
  latitude: number
  longitude: number
  description: string
  distanceKm: number
  source: 'OpenStreetMap'
  sourceUrl: string
  tags: Record<string, string>
  score?: number
}

export interface UserPreferences {
  interests: PlaceCategory[]
  maxDistanceKm: number
}

export interface DiscoveryResult {
  places: Place[]
  fetchedAt: string
  source: string
}
