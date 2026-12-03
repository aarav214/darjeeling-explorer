import type { Place, UserPreferences } from '../types/place'

export function rankPlaces(
  places: Place[],
  preferences: UserPreferences,
): Place[] {
  return places
    .filter((place) => place.distanceKm <= preferences.maxDistanceKm)
    .map((place) => {
      const interestScore = preferences.interests.includes(place.category)
        ? 100
        : 35

      const distanceScore = Math.max(
        0,
        100 * (1 - place.distanceKm / preferences.maxDistanceKm),
      )

      // Interest is the strongest signal; proximity helps break ties.
      const score = interestScore * 0.7 + distanceScore * 0.3

      return {
        ...place,
        score: Math.round(score),
      }
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
}
