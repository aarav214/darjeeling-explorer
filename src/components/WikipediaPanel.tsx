import { useEffect, useState } from 'react'
import { ExternalLink, BookOpen, LoaderCircle } from 'lucide-react'
import type { Place } from '../types/place'
import { getWikipediaDetails, type WikiDetails } from '../services/wikipedia'

interface Props {
  place: Place
}

export default function WikipediaPanel({ place }: Props) {
  const [details, setDetails] = useState<WikiDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true

    setDetails(null)
    setError(false)
    setLoading(true)

    getWikipediaDetails(place)
      .then(result => {
        if (active) setDetails(result)
      })
      .catch(() => {
        if (active) setError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [place.id, place.latitude, place.longitude, place.name])

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#91a096]">
        <LoaderCircle size={17} className="animate-spin" />
        Loading destination information…
      </div>
    )
  }

  if (error || !details) {
    return (
      <div className="mt-5 rounded-xl bg-[#23352b] p-4">
        <p className="text-sm font-medium">
          {error ? 'Information unavailable' : 'No matching article found'}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#91a096]">
          We couldn't find reliable Wikipedia information for this destination.
        </p>
      </div>
    )
  }

  const intro = details.extract
    .replace(/\s+/g, ' ')
    .trim()

  const shortIntro =
    intro.length > 480 ? `${intro.slice(0, 480).trim()}…` : intro

  return (
    <section className="mt-6">
      {details.thumbnail && (
        <div className="mb-5 overflow-hidden rounded-2xl">
          <img
            src={details.thumbnail}
            alt={details.title}
            className="h-52 w-full object-cover"
            loading="lazy"
          />
          <p className="px-2 pt-2 text-[10px] text-[#91a096]">
            Image: Wikipedia ·{' '}
            <a
              href={details.articleUrl}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Source
            </a>
          </p>
        </div>
      )}

      <div className="mb-3 flex items-center gap-2 text-[#c6e5a9]">
        <BookOpen size={17} />
        <h3 className="font-semibold">About this place</h3>
      </div>

      <p className="text-sm leading-7 text-[#c4c9c3]">
        {shortIntro || 'No introduction is available for this destination.'}
      </p>

      <a
        href={details.articleUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm text-[#c6e5a9]"
      >
        Read more: {details.title}
        <ExternalLink size={15} />
      </a>
    </section>
  )
}
