import { useEffect, useState } from 'react'
import type { Place } from '../types/place'
import { searchPlaces } from '../services/placeSearch'

export function usePlaceAutocomplete(query: string) {
  const [suggestions, setSuggestions] = useState<Place[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const value = query.trim()

    if (value.length < 3) {
      setSuggestions([])
      setLoading(false)
      setError('')
      return
    }

    let active = true
    const controller = new AbortController()

    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')

      try {
        const results = await searchPlaces(value)
        if (active) setSuggestions(results.slice(0, 5))
      } catch (err) {
        if (active && !controller.signal.aborted) {
          setSuggestions([])
          setError('Suggestions are temporarily unavailable.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 300)

    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query])

  return { suggestions, loading, error }
}
