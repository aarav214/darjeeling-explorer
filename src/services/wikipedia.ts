import type { Place } from '../types/place'

const WIKI_API = 'https://en.wikipedia.org/w/api.php'

export interface WikiDetails {
  title: string
  extract: string
  history: string
  thumbnail: string | null
  articleUrl: string
}

interface WikiPage {
  pageid: number
  title: string
  extract?: string
  fullurl?: string
  thumbnail?: { source: string }
}

interface WikiResponse {
  query?: {
    pages?: Record<string, WikiPage>
  }
}

function cleanHtml(value: string): string {
  const document = new DOMParser().parseFromString(value, 'text/html')
  return document.body.textContent?.replace(/\s+/g, ' ').trim() ?? ''
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function titleScore(placeName: string, title: string): number {
  const place = normalize(placeName)
  const article = normalize(title)

  if (place === article) return 1
  if (article.includes(place) || place.includes(article)) return 0.9

  const words = placeName.toLowerCase().split(/[\s-]+/).filter(w => w.length > 2)
  const matches = words.filter(word => title.toLowerCase().includes(word))
  return words.length ? matches.length / words.length : 0
}

async function getHistory(title: string): Promise<string> {
  try {
    const params = new URLSearchParams({
      action: 'parse',
      page: title,
      prop: 'sections',
      format: 'json',
      origin: '*',
    })

    const response = await fetch(`${WIKI_API}?${params}`)
    if (!response.ok) return ''

    const data = await response.json()
    const sections = data.parse?.sections ?? []

    const historySection = sections.find((section: { line: string }) =>
      /history|historical background|early history/i.test(section.line)
    )

    if (!historySection) return ''

    const sectionParams = new URLSearchParams({
      action: 'parse',
      page: title,
      section: String(historySection.index),
      prop: 'text',
      format: 'json',
      origin: '*',
    })

    const sectionResponse = await fetch(`${WIKI_API}?${sectionParams}`)
    if (!sectionResponse.ok) return ''

    const sectionData = await sectionResponse.json()
    return cleanHtml(sectionData.parse?.text?.['*'] ?? '')
  } catch {
    return ''
  }
}

export async function getWikipediaDetails(place: Place): Promise<WikiDetails | null> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'geosearch',
    ggscoord: `${place.latitude}|${place.longitude}`,
    ggsradius: '10000',
    ggslimit: '15',
    prop: 'extracts|pageimages|info',
    explaintext: '1',
    exintro: '1',
    exchars: '1200',
    piprop: 'thumbnail',
    pithumbsize: '1400',
    inprop: 'url',
    format: 'json',
    origin: '*',
  })

  const response = await fetch(`${WIKI_API}?${params}`, {
    signal: AbortSignal.timeout(15000),
  })

  if (!response.ok) {
    throw new Error(`Wikipedia request failed (${response.status}).`)
  }

  const data = await response.json() as WikiResponse & {
    error?: { code: string; info: string }
  }

  if (data.error) {
    console.error('Wikipedia API error:', data.error)
    throw new Error(data.error.info)
  }

  const pages = Object.values(data.query?.pages ?? {})

  const bestMatch = pages
    .map(page => ({ page, score: titleScore(place.name, page.title) }))
    .sort((a, b) => b.score - a.score)[0]

  // Do not attach an unrelated nearby Wikipedia article.
  if (!bestMatch || bestMatch.score < 0.5) return null

  const page = bestMatch.page
  const history = await getHistory(page.title)

  return {
    title: page.title,
    extract: page.extract || '',
    history,
    thumbnail: page.thumbnail?.source || null,
    articleUrl: page.fullurl ||
      `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
  }
}
