import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchNearbyPlaces } from '../services/overpass'
import { rankPlaces } from '../algorithms/rankPlaces'
import type { Place, UserPreferences } from '../types/place'
import { fallbackPlaces } from '../data/fallbackPlaces'

const DEFAULT_PREFERENCES: UserPreferences = {
  interests: ['viewpoint', 'heritage', 'nature', 'culture', 'food'],
  maxDistanceKm: 10,
}

const CACHE_KEY = 'darjeeling-explorer-places-v1'

interface PlacesCache {
  places: Place[]
  lastUpdated: string
}

function readCache(): PlacesCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw) as PlacesCache

    if (!Array.isArray(parsed.places) || typeof parsed.lastUpdated !== 'string') {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export function useNearbyPlaces() {
  const [initialCache] = useState(() => readCache())

  const [places, setPlaces] = useState<Place[]>(
    () => initialCache?.places?.length ? initialCache.places : fallbackPlaces,
  )
  const placesRef = useRef(places)
  placesRef.current = places

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(
    () => initialCache?.lastUpdated ?? null,
  )

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const result = await fetchNearbyPlaces()
      const ranked = rankPlaces(result.places, DEFAULT_PREFERENCES)

      setPlaces(ranked)
      setLastUpdated(result.fetchedAt)

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            places: ranked,
            lastUpdated: result.fetchedAt,
          }),
        )
      } catch (cacheError) {
        console.warn('Could not save places cache:', cacheError)
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not load places.'

      if (placesRef.current.length > 0) {
        console.warn('Live refresh unavailable. Keeping local places:', message)
        setError(null)
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { places, loading, error, lastUpdated, refresh }
}
