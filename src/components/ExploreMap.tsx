import { useEffect, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
} from 'react-leaflet'
import { MapPin } from 'lucide-react'
import type { Place } from '../types/place'

interface ExploreMapProps {
  places: Place[]
  onSelect: (place: Place) => void
  focusedPlace?: Place | null
}

function MapUpdater({ place }: { place?: Place | null }) {
  const map = useMap()

  useEffect(() => {
    if (place) {
      map.flyTo([place.latitude, place.longitude], 15, {
        duration: 0.8,
      })
    }
  }, [place, map])

  return null
}

export default function ExploreMap({
  places,
  onSelect,
  focusedPlace,
}: ExploreMapProps) {
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    setSelected(focusedPlace?.id ?? null)
  }, [focusedPlace])

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] tracking-[.2em] text-[#91a096]">
            FIND YOUR WAY
          </p>
          <h2 className="mt-1 text-xl font-semibold">Explore the map</h2>
        </div>
        <span className="rounded-full bg-[#c6e5a9]/10 px-3 py-1 text-[10px] text-[#c6e5a9]">
          {places.length} places
        </span>
      </div>

      {places.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <MapContainer
            center={[27.041, 88.266]}
            zoom={12}
            scrollWheelZoom={false}
            style={{ height: '320px', width: '100%', background: '#18221d' }}
          >
            <MapUpdater place={focusedPlace} />

            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {places.map(place => (
              <CircleMarker
                key={place.id}
                center={[place.latitude, place.longitude]}
                radius={selected === place.id ? 10 : 7}
                pathOptions={{
                  color: '#101714',
                  fillColor: selected === place.id ? '#f0c674' : '#b9df9b',
                  fillOpacity: 1,
                  weight: 2,
                }}
                eventHandlers={{
                  click: () => {
                    setSelected(place.id)
                    onSelect(place)
                  },
                }}
              >
                <Popup>
                  <div style={{ minWidth: 150, color: '#18221d' }}>
                    <strong>{place.name}</strong>
                    <p style={{ margin: '5px 0', fontSize: 12 }}>
                      {place.category} · {place.distanceKm} km from Darjeeling
                    </p>
                    <a
                      href={place.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View on OpenStreetMap ↗
                    </a>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-white/10 bg-[#1b2520] text-sm text-[#91a096]">
          No mapped places to display yet.
        </div>
      )}

      <p className="mt-2 text-[10px] leading-relaxed text-[#91a096]">
        Map data © OpenStreetMap contributors.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {places.slice(0, 8).map(place => (
          <button
            key={place.id}
            onClick={() => {
              setSelected(place.id)
              onSelect(place)
            }}
            className={`flex items-center gap-2 rounded-xl border p-3 text-left transition ${
              selected === place.id
                ? 'border-[#b9df9b]/50 bg-[#b9df9b]/10'
                : 'border-white/10 bg-[#1b2520]'
            }`}
          >
            <MapPin size={16} className="shrink-0 text-[#c6e5a9]" />
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium">
                {place.name}
              </span>
              <span className="text-[10px] capitalize text-[#91a096]">
                {place.category}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
