import type { DiscoveryResult } from '../types/place'
import { normalizePlaces } from '../algorithms/normalizePlaces'
import type { OverpassElement } from '../algorithms/normalizePlaces'

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

const DARJEELING = {
  latitude: 27.041,
  longitude: 88.266,
  radius: 4000,
}

const query = `
[out:json][timeout:25];
(
  nwr(around:${DARJEELING.radius},${DARJEELING.latitude},${DARJEELING.longitude})[name][tourism];
  nwr(around:${DARJEELING.radius},${DARJEELING.latitude},${DARJEELING.longitude})[name][historic];
  nwr(around:${DARJEELING.radius},${DARJEELING.latitude},${DARJEELING.longitude})[name][natural];
  nwr(around:${DARJEELING.radius},${DARJEELING.latitude},${DARJEELING.longitude})[name][leisure];
  nwr(around:${DARJEELING.radius},${DARJEELING.latitude},${DARJEELING.longitude})[name][amenity~"restaurant|cafe|museum|arts_centre"];
  nwr(around:${DARJEELING.radius},${DARJEELING.latitude},${DARJEELING.longitude})[name][shop];
);
out center tags;
`

async function fetchFromEndpoint(endpoint: string): Promise<DiscoveryResult> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      Accept: 'application/json',
    },
    body: new URLSearchParams({ data: query }).toString(),
    signal: AbortSignal.timeout(30000),
  })

  const body = await response.text()

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${body.slice(0, 200)}`)
  }

  let data: { elements?: OverpassElement[] }

  try {
    data = JSON.parse(body)
  } catch {
    throw new Error(
      `Server returned non-JSON data: ${body.slice(0, 200)}`
    )
  }

  if (!Array.isArray(data.elements)) {
    throw new Error('Overpass response has no valid elements array.')
  }

  return {
    places: normalizePlaces(data.elements),
    fetchedAt: new Date().toISOString(),
    source: `OpenStreetMap via ${new URL(endpoint).hostname}`,
  }
}

async function fetchNearbyPlacesImpl(): Promise<DiscoveryResult> {
  const errors: string[] = []

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.info('Trying Overpass:', endpoint)
      const result = await fetchFromEndpoint(endpoint)
      console.info(`Loaded ${result.places.length} places from ${result.source}`)
      return result
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.warn(`Overpass failed (${endpoint}):`, message)
      errors.push(`${new URL(endpoint).hostname}: ${message}`)
    }
  }

  throw new Error(
    `All Overpass servers failed. ${errors.join(' | ')}`
  )
}

// Share simultaneous requests between callers.
let inFlightRequest: Promise<DiscoveryResult> | null = null

export async function fetchNearbyPlaces(): Promise<DiscoveryResult> {
  if (inFlightRequest) return inFlightRequest

  const request = fetchNearbyPlacesImpl()
  inFlightRequest = request

  try {
    return await request
  } finally {
    if (inFlightRequest === request) {
      inFlightRequest = null
    }
  }
}
